import db from "../models/db.js";

const requireLogin = async (req, res, next) => {
    try {
        if (!req.session?.userId) {
            return res.redirect("/login");
        }

        const result = await db.query(
            `
            SELECT
                u.id,
                u.email,
                r.role_name
            FROM users AS u
            JOIN roles AS r
                ON r.id = u.role_id
            WHERE u.id = $1
            `,
            [req.session.userId]
        );

        const user = result.rows[0];

        if (!user) {
            req.session.destroy(() => {
                res.redirect("/login");
            });
            return;
        }

        req.user = user;
        res.locals.isLoggedIn = true;
        res.locals.currentUser = user;

        return next();
    } catch (error) {
        return next(error);
    }
};

const requireRole = (roleName) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).send("You must be signed in");
        }

        if (req.user.role_name !== roleName) {
            return res.status(403).send("You do not have permission");
        }

        return next();
    };
};

export { requireLogin, requireRole };