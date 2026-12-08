import { getStandardDashboard, createSellerApplication } from "../../models/standUser/standUser.js";
const standardDashboard = async (req, res, next) => {
    try {
        const userData = await getStandardDashboard(req.user.id);

        return res.render("dashboard", {
            title: "Dashboard",
            user: userData.profile,
            orders: userData.recentOrders
        });
    } catch (error) {
        return next(error);
    }
};

const processSellerApplication = async (req, res, next) => {
    try {
        const application = await createSellerApplication(
            req.user.id,
            req.body.userDescription
        );

        if (!application) {
            req.flash(
                "info",
                "Your seller application is already pending or has been approved."
            );
            return res.redirect("/dashboard");
        }

        req.flash(
            "success",
            "Your seller application was submitted for review."
        );
        return res.redirect("/dashboard");
    } catch (error) {
        return next(error);
    }
};

export { standardDashboard, processSellerApplication };
