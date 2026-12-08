const requireLogin = (req, res, next) => {
    if (!req.user) {
        req.flash("error", "Please log in to access that page.");
        return res.redirect("/login");
    }

    return next();
};

const requireRole = (roleName) => {
    return (req, res, next) => {
        if (!req.user) {
            req.flash("error", "Please log in to access that page.");
            return res.redirect("/login");
        }

        if (req.user.role_name !== roleName) {
            req.flash("error", "You do not have permission to access that page.");
            return res.redirect("/");
        }

        return next();
    };
};

export { requireLogin, requireRole };
