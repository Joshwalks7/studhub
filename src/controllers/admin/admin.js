import { 
    getAllApplications, 
    getAllUsers, 
    getAllComments, 
    editUser, 
    deleteUser, 
    updateApplication, 
    updateComment, 
    deleteComment 
 } from "../../models/admin/admin.js";

const adminDashboard = async (req, res, next) => {
    const users = await getAllUsers();
    const applications = await getAllApplications();
    const comments = await getAllComments();

    res.render("admin", {
        title: "Admin",
        users,
        applications,
        comments
    });
}

const processApplication = async (req, res, next) => {
    const applicationId = Number.parseInt(req.params.applicationId, 10);
    const { status } = req.body;
    const allowedStatuses = ["approved", "rejected"];

    if (!Number.isInteger(applicationId) || !allowedStatuses.includes(status)) {
        req.flash("error", "Invalid seller application decision");
        return res.redirect("/admin");
    }

    try {
        const adminId = req.user.id;
        const result = await updateApplication(applicationId, status, adminId);

        if (!result) {
            req.flash("info", "That application was already reviewed or could not be found.");
            return res.redirect("/admin");
        }

        req.flash("success", `Seller application ${status} successfully.`);
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error updating seller application:", error);
        req.flash("error", "Unable to update seller application.");
        return res.redirect("/admin");
    }
};

const processEditUser = async (req, res, next) => {
    try {
        const updatedUser = req.body.updatedUser;
        const result = editUser(updatedUser);
        if (!result) {
            req.flash("error", "Error updating user");
            res.redirect("/admin");
        }
        req.flash("success", "User successfully updated");
        return res.redirect("/admin");
    } catch (error) {
        console.error(error);
        return res.redirect("/admin");
    }
}

export { adminDashboard, processApplication };
