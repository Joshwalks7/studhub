import db from "../db.js";

const getAllApplications = async () => {
    const result = await db.query(
        `
        SELECT
            sa.id AS application_id,
            sa.user_id,
            u.name,
            u.email,
            sa.description,
            sa.status,
            sa.reviewed_by,
            sa.reviewed_at,
            sa.created_at,
            sa.updated_at
        FROM seller_applications AS sa
        JOIN users AS u
            ON u.id = sa.user_id
        ORDER BY
            CASE WHEN sa.status = 'pending' THEN 0 ELSE 1 END,
            sa.created_at DESC
        `
    );

    return result.rows;
};

const getAllUsers = async () => {
    const result = await db.query(
        `
        SELECT
            u.id,
            u.name,
            u.email,
            r.role_name,
            u.is_admin,
            u.is_active,
            u.admin_message,
            u.seller_status,
            u.created_at,
            COUNT(DISTINCT o.id)::INTEGER AS order_count,
            COUNT(DISTINCT l.id)::INTEGER AS listing_count
        FROM users AS u
        JOIN roles AS r
            ON r.id = u.role_id
        LEFT JOIN orders AS o
            ON o.buyer_id = u.id
        LEFT JOIN listings AS l
            ON l.seller_id = u.id
        GROUP BY
            u.id,
            u.name,
            u.email,
            r.role_name,
            u.is_admin,
            u.is_active,
            u.admin_message,
            u.seller_status,
            u.created_at
        ORDER BY u.created_at DESC
        `
    );

    return result.rows.map((user) => ({
        ...user,
        order_count: Number(user.order_count),
        listing_count: Number(user.listing_count)
    }));
};

const getAllReviews = async () => {
    const result = await db.query(
        `
        SELECT
            sr.id AS review_id,
            sr.reviewer_id,
            sr.vendor_id,
            sr.order_id,
            sr.rating,
            sr.comment,
            sr.status,
            sr.reviewed_by,
            sr.reviewed_at,
            sr.created_at,
            sr.updated_at,
            reviewer.name AS reviewer_name,
            vendor.name AS vendor_name,
            admin.name AS reviewer_admin_name
        FROM seller_reviews AS sr
        JOIN users AS reviewer
            ON reviewer.id = sr.reviewer_id
        JOIN users AS vendor
            ON vendor.id = sr.vendor_id
        LEFT JOIN users AS admin
            ON admin.id = sr.reviewed_by
        ORDER BY
            CASE WHEN sr.status = 'pending' THEN 0 ELSE 1 END,
            sr.created_at DESC
        `
    );

    return result.rows.map((review) => ({
        ...review,
        rating: Number(review.rating)
    }));
};

const editUser = async (userId, name, email, roleName, sellerStatus, adminMessage) => {
    const allowedRoles = ["standard", "vendor", "admin"];
    const allowedSellerStatuses = [
        "not_applied",
        "pending",
        "approved",
        "rejected"
    ];

    if (!allowedRoles.includes(roleName)) {
        throw new Error("Invalid user role");
    }

    if (!allowedSellerStatuses.includes(sellerStatus)) {
        throw new Error("Invalid seller status");
    }

    const result = await db.query(
        `
        UPDATE users
        SET
            name = $1,
            email = $2,
            role_id = (
                SELECT id
                FROM roles
                WHERE role_name = $3
            ),
            admin_message = $4,
            seller_status = $5,
            updated_at = NOW()
        WHERE id = $6::BIGINT
        RETURNING id, name, email, role_id, admin_message, seller_status, updated_at
        `,
        [name.trim(), email.trim().toLowerCase(), roleName, adminMessage?.trim() || null, sellerStatus, userId]
    );

    return result.rows[0] ?? null;
};

const deactivateUser = async (userId) => {
    const result = await db.query(
        `
        UPDATE users
        SET
            is_active = FALSE,
            updated_at = NOW()
        WHERE id = $1::BIGINT
            AND is_active = TRUE
        RETURNING id, name, email, is_active
        `,
        [userId]
    );

    return result.rows[0] ?? null;
};

const updateApplication = async (applicationId, status, adminId) => {
    const allowedStatuses = ["approved", "rejected"];

    if (!allowedStatuses.includes(status)) {
        throw new Error("Invalid seller application status");
    }

    const client = await db.connect();

    try {
        await client.query("BEGIN");

        const applicationResult = await client.query(
            `
            UPDATE seller_applications
            SET
                status = $1,
                reviewed_by = $2,
                reviewed_at = NOW(),
                updated_at = NOW()
            WHERE id = $3
                AND status = 'pending'
            RETURNING id, user_id, status, reviewed_by, reviewed_at
            `,
            [status, adminId, applicationId]
        );

        const application = applicationResult.rows[0];

        if (!application) {
            await client.query("ROLLBACK");
            return null;
        }

        const roleName = status === "approved" ? "vendor" : "standard";

        const userResult = await client.query(
            `
            UPDATE users
            SET
                seller_status = $1,
                role_id = (
                    SELECT id
                    FROM roles
                    WHERE role_name = $2
                ),
                updated_at = NOW()
            WHERE id = $3
            RETURNING id, seller_status, role_id
            `,
            [status, roleName, application.user_id]
        );

        if (userResult.rowCount === 0) {
            throw new Error("Applicant account could not be updated");
        }

        await client.query("COMMIT");

        return {
            application,
            user: userResult.rows[0]
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const approveReview = async (reviewId, adminId) => {
    const result = await db.query(
        `
        UPDATE seller_reviews
        SET
            status = 'visible',
            reviewed_by = $2::BIGINT,
            reviewed_at = NOW(),
            updated_at = NOW()
        WHERE id = $1::BIGINT
            AND status = 'pending'
        RETURNING id, status, reviewed_by, reviewed_at
        `,
        [reviewId, adminId]
    );

    return result.rows[0] ?? null;
};

const deleteReview = async (reviewId) => {
    const result = await db.query(
        `
        DELETE FROM seller_reviews
        WHERE id = $1::BIGINT
        RETURNING id, reviewer_id, vendor_id
        `,
        [reviewId]
    );

    return result.rows[0] || null;
};

const activateUser = async (userId) => {
    const result = await db.query(
        `
        UPDATE users
        SET
            is_active = TRUE,
            updated_at = NOW()
        WHERE id = $1::BIGINT
            AND is_active = FALSE
        RETURNING id, name, email, is_active
        `,
        [userId]
    );

    return result.rows[0] ?? null;
}

export { 
    getAllApplications, 
    getAllUsers, 
    getAllReviews, 
    editUser, 
    deactivateUser, 
    updateApplication, 
    approveReview, 
    deleteReview,
    activateUser
};
