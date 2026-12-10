import db from "../db.js";

const getVendorDashboard = async (sellerId) => {
    const [ordersResult, listingsResult, incomeResult] = await Promise.all([
        db.query(
            `
            SELECT
                oi.id AS order_item_id,
                oi.order_id,
                oi.listing_id,
                oi.quantity,
                oi.unit_price,
                oi.item_total,
                oi.fulfillment_status,
                o.status AS order_status,
                o.created_at AS order_created_at,
                l.listing_name,
                l.image_url
            FROM order_items AS oi
            JOIN orders AS o
                ON o.id = oi.order_id
            JOIN listings AS l
                ON l.id = oi.listing_id
            WHERE oi.seller_id = $1
            ORDER BY o.created_at DESC, oi.id
            `,
            [sellerId]
        ),
        db.query(
            `
            SELECT
                id,
                listing_name,
                price,
                quantity_available,
                status,
                image_url,
                created_at,
                updated_at
            FROM listings
            WHERE seller_id = $1
            ORDER BY created_at DESC
            `,
            [sellerId]
        ),
        db.query(
            `
            SELECT COALESCE(SUM(oi.item_total), 0) AS gross_income
            FROM order_items AS oi
            JOIN orders AS o
                ON o.id = oi.order_id
            WHERE oi.seller_id = $1
                AND o.status <> 'cancelled'
            `,
            [sellerId]
        )
    ]);

    const activeOrders = ordersResult.rows.filter((order) => (
        order.order_status !== "cancelled" &&
        !["delivered", "cancelled"].includes(order.fulfillment_status)
    ));

    const activeOrderIds = new Set(
        activeOrders.map((order) => order.order_id)
    );

    const activeListings = listingsResult.rows.filter((listing) => (
        listing.status === "available" &&
        Number(listing.quantity_available) > 0
    ));

    return {
        orders: ordersResult.rows,
        listings: listingsResult.rows,
        activeOrders,
        activeListings,
        activeOrderCount: activeOrderIds.size,
        activeListingCount: activeListings.length,
        grossIncome: Number(incomeResult.rows[0].gross_income)
    };
};

const createListing = async (sellerId, listing) => {
    const result = await db.query(
        `
        INSERT INTO listings
            (
                seller_id,
                listing_name,
                description,
                price,
                condition,
                completion_percent,
                quantity_available,
                image_url,
                image_attribution
            )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *
        `,
        [
            sellerId,
            listing.listingName,
            listing.description,
            listing.price,
            listing.condition,
            listing.completionPercent,
            listing.quantityAvailable,
            listing.imageUrl,
            listing.imageAttribution
        ]
    );

    return result.rows[0];
};

const updateListingInventory = async (sellerId, listingId, quantityAvailable) => {
    const result = await db.query(
        `
        UPDATE listings
        SET
            quantity_available = $1,
            status = CASE
                WHEN $1 = 0 THEN 'sold'
                ELSE 'available'
            END,
            updated_at = NOW()
        WHERE id = $2
            AND seller_id = $3
        RETURNING *
        `,
        [quantityAvailable, listingId, sellerId]
    );

    return result.rows[0] || null;
};

const updateFulfillmentStatus = async (sellerId, orderItemId, fulfillmentStatus) => {
    const client = await db.connect();

    try {
        await client.query("BEGIN");

        const currentItemResult = await client.query(
            `
            SELECT
                id,
                order_id,
                fulfillment_status
            FROM order_items
            WHERE id = $1
                AND seller_id = $2
            FOR UPDATE;
            `,
            [orderItemId, sellerId]
        );

        const currentItem = currentItemResult.rows[0];

        if (!currentItem) {
            await client.query("ROLLBACK");
            return null;
        }

        const previousStatus = currentItem.fulfillment_status;

        const itemResult = await client.query(
            `
            UPDATE order_items
            SET
                fulfillment_status = $1,
                updated_at = NOW()
            WHERE id = $2
                AND seller_id = $3
            RETURNING id, order_id, fulfillment_status;
            `,
            [fulfillmentStatus, orderItemId, sellerId]
        );

        const updatedItem = itemResult.rows[0];

        await client.query(
            `
            INSERT INTO order_status_history (
                order_id,
                order_item_id,
                changed_by,
                previous_status,
                new_status
            )
            VALUES ($1, $2, $3, $4, $5)
            `,
            [
                updatedItem.order_id,
                updatedItem.id,
                sellerId,
                previousStatus,
                updatedItem.fulfillment_status
            ]
        );

        const orderResult = await client.query(
            `
            WITH item_statuses AS (
                SELECT
                    BOOL_AND(fulfillment_status = 'cancelled') AS all_cancelled,
                    BOOL_AND(
                        fulfillment_status IN ('delivered', 'cancelled')
                    ) AS all_complete,
                    BOOL_OR(fulfillment_status = 'shipped') AS has_shipped,
                    BOOL_OR(fulfillment_status = 'processing') AS has_processing
                FROM order_items
                WHERE order_id = $1
            )
            UPDATE orders AS o
            SET
                status = CASE
                    WHEN item_statuses.all_cancelled THEN 'cancelled'
                    WHEN item_statuses.all_complete THEN 'delivered'
                    WHEN item_statuses.has_shipped THEN 'shipped'
                    WHEN item_statuses.has_processing THEN 'processing'
                    ELSE 'pending'
                END,
                updated_at = NOW()
            FROM item_statuses
            WHERE o.id = $1
            RETURNING o.id, o.status;
            `,
            [updatedItem.order_id]
        );

        const updatedOrder = orderResult.rows[0];

        if (!updatedOrder) {
            throw new Error("Parent order could not be updated");
        }

        await client.query("COMMIT");

        return {
            ...updatedItem,
            order_status: updatedOrder.status
        };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getVendorProfile = async (vendorId) => {
    const result = await db.query(
        `
        SELECT
            u.id,
            u.name,
            u.created_at,
            COUNT(sr.id)::INTEGER AS review_count,
            COALESCE(AVG(sr.rating), 0) AS average_rating
        FROM users AS u
        JOIN roles AS r
            ON r.id = u.role_id
        LEFT JOIN seller_reviews AS sr
            ON sr.vendor_id = u.id
            AND sr.status = 'visible'
        WHERE u.id = $1
            AND r.role_name = 'vendor'
            AND u.seller_status = 'approved'
        GROUP BY u.id, u.name, u.created_at;
        `,
        [vendorId]
    );

    const vendor = result.rows[0];

    if (!vendor) {
        return null;
    }

    return {
        ...vendor,
        review_count: Number(vendor.review_count),
        average_rating: Number(vendor.average_rating)
    };
}
const getVisibleSellerReviews = async (vendorId) => {
    const result = await db.query(
        `
        SELECT
            sr.id,
            sr.reviewer_id,
            sr.rating,
            sr.comment,
            sr.created_at,
            u.name AS reviewer_name
        FROM seller_reviews AS sr
        JOIN users AS u
            ON u.id = sr.reviewer_id
        WHERE sr.vendor_id = $1
            AND sr.status = 'visible'
        ORDER BY sr.created_at DESC
        `,
        [vendorId]
    );

    return result.rows.map((review) => ({
        ...review,
        rating: Number(review.rating)
    }));
};
const getVendorListings = async (vendorId) => {
    const result = await db.query(
        `
        SELECT
            id,
            listing_name,
            description,
            price,
            condition,
            completion_percent,
            quantity_available,
            image_url,
            image_attribution,
            created_at
        FROM listings
        WHERE seller_id = $1
            AND status = 'available'
            AND quantity_available > 0
        ORDER BY created_at DESC
        `,
        [vendorId]
    );

    return result.rows;
};

const getReviewableOrder = async (userId, vendorId) => {
    const result = await db.query(
        `
        SELECT
            o.id AS order_id
        FROM orders AS o
        JOIN order_items AS oi
            ON oi.order_id = o.id
        WHERE o.buyer_id = $1::BIGINT
            AND oi.seller_id = $2::BIGINT
            AND o.status <> 'cancelled'
            AND oi.fulfillment_status <> 'cancelled'
            AND NOT EXISTS (
                SELECT 1
                FROM seller_reviews AS sr
                WHERE sr.reviewer_id = $1::BIGINT
                    AND sr.vendor_id = $2::BIGINT
            )
        ORDER BY o.created_at DESC
        LIMIT 1
        `,
        [userId, vendorId]
    );

    return result.rows[0] || null;
};

const createSellerReview = async (
    reviewerId,
    vendorId,
    orderId,
    rating,
    comment
) => {
    const cleanComment = comment?.trim();

    if (!cleanComment) {
        throw new Error("Review comment is required");
    }

    const result = await db.query(
        `
        INSERT INTO seller_reviews
            (reviewer_id, vendor_id, order_id, rating, comment)
        SELECT $1::BIGINT, $2::BIGINT, $3::BIGINT, $4::SMALLINT, $5
        WHERE $1::BIGINT <> $2::BIGINT
            AND EXISTS (
                SELECT 1
                FROM orders AS o
                JOIN order_items AS oi
                    ON oi.order_id = o.id
                    WHERE o.id = $3::BIGINT
                    AND o.buyer_id = $1::BIGINT
                    AND oi.seller_id = $2::BIGINT
                    AND o.status <> 'cancelled'
                    AND oi.fulfillment_status <> 'cancelled'
            )
            AND NOT EXISTS (
                SELECT 1
                FROM seller_reviews AS sr
                WHERE sr.reviewer_id = $1::BIGINT
                    AND sr.vendor_id = $2::BIGINT
            )
        RETURNING id, reviewer_id, vendor_id, order_id, rating, comment, status, created_at
        `,
        [reviewerId, vendorId, orderId, rating, cleanComment]
    );

    return result.rows[0] || null;
};

const updateSellerReview = async (reviewId, userId, rating, comment) => {
    const cleanComment = comment?.trim();

    if (
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        !cleanComment
    ) {
        throw new Error("Invalid review data");
    }

    const result = await db.query(
        `
        UPDATE seller_reviews
        SET
            rating = $1::SMALLINT,
            comment = $2,
            status = 'pending',
            updated_at = NOW()
        WHERE id = $3::BIGINT
            AND reviewer_id = $4::BIGINT
        RETURNING
            id,
            reviewer_id,
            vendor_id,
            order_id,
            rating,
            comment,
            status,
            updated_at
        `,
        [rating, cleanComment, reviewId, userId]
    );

    return result.rows[0] || null;
};

const deleteReview = async (vendorId, reviewId, reviewerId) => {
    const result = await db.query(
        `
        DELETE FROM seller_reviews
        WHERE id = $1::BIGINT
            AND vendor_id = $2::BIGINT
            AND reviewer_id = $3::BIGINT
        RETURNING id, reviewer_id, vendor_id
        `,
        [reviewId, vendorId, reviewerId]
    );

    return result.rows[0] || null;
};


export {
    getVendorDashboard,
    createListing,
    updateListingInventory,
    updateFulfillmentStatus,
    getVendorListings,
    getVisibleSellerReviews,
    getVendorProfile,
    getReviewableOrder,
    createSellerReview,
    updateSellerReview,
    deleteReview
};
