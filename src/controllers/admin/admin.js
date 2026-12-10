import { 
    getAllApplications, 
    getAllUsers, 
    getAllReviews, 
    editUser, 
    deactivateUser, 
    updateApplication, 
    approveReview, 
    deleteReview,
    activateUser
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
};

const processEditUser = async (req, res, next) => {
    const userId = Number.parseInt(req.params.userId, 10);
    const { name, email, roleName, sellerStatus, adminMessage } = req.body;

    if (
        !Number.isInteger(userId) ||
        userId < 1 ||
        !name?.trim() ||
        !email?.trim() ||
        !roleName ||
        !sellerStatus
    ) {
        req.flash("error", "Please provide valid user information");
        return res.redirect("/admin");
    }

    try {
        const result = await editUser(
            userId,
            name,
            email,
            roleName,
            sellerStatus,
            adminMessage
        );

        if (!result) {
            req.flash("error", "Error updating user");
            return res.redirect("/admin");
        }

        req.flash("success", "User successfully updated");
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error updating user:", error);
        req.flash("error", "Unable to update user");
        return res.redirect("/admin");
    }
};

const processDeactivateUser = async (req, res) => {
    const userId = Number.parseInt(req.params.userId, 10);

    if (!Number.isInteger(userId) || userId < 1) {
        req.flash("error", "Invalid user ID");
        return res.redirect("/admin");
    }

    try {
        const deletedUser = await deactivateUser(userId);

        if (!deletedUser) {
            req.flash("info", "User was already inactive or could not be found");
            return res.redirect("/admin");
        }

        req.flash("success", "User account deactivated");
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error deactivating user:", error);
        req.flash("error", "Unable to deactivate user.");
        return res.redirect("/admin");
    }
};

const processActivateUser = async (req, res) => {
    const userId = Number.parseInt(req.params.userId, 10);

    if (!Number.isInteger(userId) || userId < 1) {
        req.flash("error", "Invalid user ID");
        return res.redirect("/admin");
    }

    try {
        const activatedUser = await activateUser(userId);

        if (!activatedUser) {
            req.flash("info", "User was already active or could not be found");
            return res.redirect("/admin");
        }

        req.flash("success", "User account activated");
        return res.redirect("/admin");
    } catch (error) {
        console.error("Error activating user:", error);
        req.flash("error", "Unable to activate user.");
        return res.redirect("/admin");
    }
};


export {
    adminDashboard,
    processApplication,
    processReviewApproval,
    processDeleteRequest,
    processEditUser,
    processDeactivateUser,
    processActivateUser
};
