import { getStandardDashboard } from "../../models/standUser/standUser.js";
const standardDashboard = async (req, res, next) => {
    try {
        const userData = await getStandardDashboard(req.user.id);

        return res.render("dashboard", {
            title: "Dashboard",
            userData
        });
    } catch (error) {
        return next(error);
    }
};

export { standardDashboard };