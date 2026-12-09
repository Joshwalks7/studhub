import { 
    getAllApplications, 
    getAllUsers, 
    getAllReviews, 
    editUser, 
    deleteUser, 
    updateApplication, 
    approveReview, 
    deleteReview 
 } from "../../models/admin/admin.js";

const adminDashboard = async (req, res, next) => {
    try {
        const [users, applications, reviews] = await Promise.all([
            getAllUsers(),
            getAllApplications(),
            getAllReviews()
        ]);

        return res.render("admin", {
            title: "Admin",
            users,
            applications,
            reviews
        });
    } catch (error) {
        return next(error);
    }
};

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

const processReviewApproval = async (req, res, next) => {
    const reviewId = Number.parseInt(req.params.reviewId, 10);

    if (!Number.isInteger(reviewId) || reviewId < 1) {
        req.flash("error", "Invalid review ID");
        return res.redirect("/admin");
    }
    try {
        const adminId = req.user.id;
        const approval = await approveReview(reviewId, adminId);

        if(!approval) {
            req.flash("info", "That review was already processed or could not be found");
            return res.redirect("/admin");
        }

        req.flash("success", "Successfully approved review");
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error approving review:", error);
        req.flash("error", "Unable to approve review");
        return res.redirect("/admin");
    }
};

const processDeleteRequest = async (req, res, next) => {
    const reviewId = Number.parseInt(req.params.reviewId, 10);

    if (!Number.isInteger(reviewId) || reviewId < 1) {
        req.flash("error", "Invalid review ID");
        return res.redirect("/admin");
    }

    try {
        const deletedReview = await deleteReview(reviewId);
        if (!deletedReview) {
            req.flash("info", "That review was already deleted or could not be found");
            return res.redirect("/admin");
        }
        req.flash("success", "Successfully deleted review");
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error deleting review:", error);
        req.flash("error", "Unable to delete review");
        return res.redirect("/admin");
    }
}

const processEditUser = async (req, res, next) => {
    try {
        const updatedUser = req.body.updatedUser;
        const result = await editUser(updatedUser);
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

export {
    adminDashboard,
    processApplication,
    processReviewApproval,
    processDeleteRequest
};