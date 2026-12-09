import db from "../db.js";

const getAllListings = async () => {
    const query = `
        SELECT
            id,
            seller_id,
            listing_name,
            description,
            price,
            condition,
            completion_percent,
            image_url,
            image_attribution,
            status,
            created_at
        FROM listings
        WHERE status = 'available'
        ORDER BY created_at DESC
    `;

    const result = await db.query(query);

    return result.rows;
};

const getListingById = async (listingId) => {
    const query = `
        SELECT
            id,
            seller_id,
            listing_name,
            description,
            price,
            quantity_available,
            condition,
            completion_percent,
            image_url,
            image_attribution,
            status,
            created_at
        FROM listings
        WHERE id = $1
    `;

    const result = await db.query(query, [listingId]);

    return result.rows[0] || null;
}

export { getAllListings, getListingById };