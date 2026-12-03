const requireLogin = (req, res, next) => {
    if (!req.user) {
        return res.redirect("/login");
    }

    return next();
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
