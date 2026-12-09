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

const updateApplication = async (req, res, next) => {
    const applicationId = req.params.applicationId;
}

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

export { adminDashboard, updateApplication };