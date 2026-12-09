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

}

const getAllComments = async () => {
    
}

const editUser = async (userId) => {

}

const deleteUser = async (userId) => {

}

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

const updateComment = async () => {

}

const deleteComment = async () => {

}

export { 
    getAllApplications, 
    getAllUsers, 
    getAllComments, 
    editUser, 
    deleteUser, 
    updateApplication, 
    updateComment, 
    deleteComment 
};
