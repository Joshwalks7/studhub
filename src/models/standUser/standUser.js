import db from "../db.js";

const getStandardDashboard = async (userId) => {
    const [profileResult, ordersResult] = await Promise.all([
        db.query(
            `
            SELECT
                u.id,
                u.name,
                u.email,
                r.role_name,
                u.seller_status,
                u.created_at,
                COUNT(DISTINCT o.id)::INTEGER AS order_count,
                COALESCE(
                    SUM(
                        CASE
                            WHEN o.status <> 'cancelled' THEN o.total
                            ELSE 0
                        END
                    ),
                    0
                ) AS total_spent
            FROM users AS u
            JOIN roles AS r
                ON r.id = u.role_id
            LEFT JOIN orders AS o
                ON o.buyer_id = u.id
            WHERE u.id = $1
            GROUP BY
                u.id,
                u.name,
                u.email,
                r.role_name,
                u.seller_status,
                u.created_at
            `,
            [userId]
        ),
        db.query(
            `
            SELECT
                o.id AS order_id,
                o.status,
                o.total,
                o.created_at
            FROM orders AS o
            WHERE o.buyer_id = $1
            ORDER BY o.created_at DESC
            LIMIT 5
            `,
            [userId]
        )
    ]);

    const profile = profileResult.rows[0];

    if (!profile) {
        return null;
    }

    return {
        profile: {
            ...profile,
            order_count: Number(profile.order_count),
            total_spent: Number(profile.total_spent)
        },
        recentOrders: ordersResult.rows
    };
};

export { getStandardDashboard };
