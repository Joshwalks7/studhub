import db from "../models/db.js";

const assets = (req, res, next) => {
    res.locals.styles = [];

    res.addStyle = (style) => {
        res.locals.styles.push(style);
    };

    res.locals.renderStyles = () => {
        return res.locals.styles.join("\n");
    };

    next();
};

const addLocalVariables = async (req, res, next) => {
    res.locals.currentYear = new Date().getFullYear();
    res.locals.NODE_ENV = process.env.NODE_ENV?.toLowerCase() || "production";
    res.locals.queryParams = { ...req.query };
    res.locals.isLoggedIn = false;
    res.locals.currentUser = null;
    req.user = null;

    try {
        if (req.session?.userId) {
            const result = await db.query(
                `
                SELECT
                    u.id,
                    u.name,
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

            if (user) {
                req.user = user;
                res.locals.currentUser = user;
                res.locals.isLoggedIn = true;
            }
        }

        return next();
    } catch (error) {
        return next(error);
    }
};

export { addLocalVariables };
export default assets;
