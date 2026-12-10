import {
    createListing,
    getVendorDashboard,
    updateFulfillmentStatus,
    updateListingInventory,
    getVendorListings,
    getVisibleSellerReviews,
    getVendorProfile,
    getReviewableOrder,
    createSellerReview,
    updateSellerReview,
    deleteReview
} from "../../models/vendor/vendor.js";

const vendorDashboard = async (req, res, next) => {
    try {
        const vendorData = await getVendorDashboard(req.user.id);

        return res.render("vendor/dashboard", {
            title: "Vendor",
            vendorData
        });
    } catch (error) {
        return next(error);
    }
};

const createVendorListing = async (req, res, next) => {
    const price = Number.parseFloat(req.body.price);
    const completionPercent = Number.parseFloat(req.body.completionPercent);
    const quantityAvailable = Number.parseInt(req.body.quantityAvailable, 10);

    if (
        !req.body.listingName ||
        !req.body.description ||
        !req.body.condition ||
        !req.body.imageUrl ||
        !Number.isFinite(price) ||
        !Number.isFinite(completionPercent) ||
        !Number.isInteger(quantityAvailable) ||
        price < 0 ||
        completionPercent < 0 ||
        completionPercent > 100 ||
        quantityAvailable < 0
    ) {
        req.flash("error", "Invalid listing data, please try again");
        return res.redirect("/vendor/dashboard");
    }

    try {
        await createListing(req.user.id, {
            listingName: req.body.listingName.trim(),
            description: req.body.description.trim(),
            price,
            condition: req.body.condition.trim(),
            completionPercent,
            quantityAvailable,
            imageUrl: req.body.imageUrl.trim(),
            imageAttribution: req.body.imageAttribution?.trim() || null
        });
        req.flash("success", "Successfully posted new listing");
        return res.redirect("/vendor/dashboard");
    } catch (error) {
        console.error("Error creating listing:", error);
        req.flash("error", "Error creating listing");
        return res.redirect("/vendor/dashboard");
    }
};

const updateVendorInventory = async (req, res, next) => {
    const listingId = Number.parseInt(req.params.listingId, 10);
    const quantityAvailable = Number.parseInt(req.body.quantityAvailable, 10);

    if (
        !Number.isInteger(listingId) ||
        !Number.isInteger(quantityAvailable) ||
        quantityAvailable < 0
    ) {
        req.flash("error", "Invalid listing or inventory quantity");
        return res.redirect("/vendor/dashboard");
    }

    try {
        const listing = await updateListingInventory(
            req.user.id,
            listingId,
            quantityAvailable
        );

        if (!listing) {
            req.flash("error", "Listing not found");
            return res.redirect("/vendor/dashboard");
        }
        req.flash("success", "Inventory updated successfully");
        return res.redirect("/vendor/dashboard");
    } catch (error) {
        req.flash("error", "Error updating inventory");
        return res.redirect("/vendor/dashboard");
    }
};

const updateVendorFulfillment = async (req, res, next) => {
    const orderItemId = Number.parseInt(req.params.orderItemId, 10);
    const allowedStatuses = [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
    ];

    if (
        !Number.isInteger(orderItemId) ||
        !allowedStatuses.includes(req.body.fulfillmentStatus)
    ) {
        req.flash("error", "Invalid order item or fulfillment status");
        return res.redirect("/vendor/dashboard");
    }

    try {
        const orderItem = await updateFulfillmentStatus(
            req.user.id,
            orderItemId,
            req.body.fulfillmentStatus
        );

        if (!orderItem) {
            req.flash("error", "Order item not found");
            return res.redirect("/vendor/dashboard");
        }
        req.flash("success", "Fulfillment status updated");
        return res.redirect("/vendor/dashboard");
    } catch (error) {
        req.flash("error", "Error updating fulfillment status");
        return res.redirect("/vendor/dashboard");
    }
};

const showVendorProfile = async (req, res, next) => {
    const vendorId = Number.parseInt(req.params.vendorId, 10);

    if (!Number.isInteger(vendorId) || vendorId < 1) {
        const error = new Error("Vendor not found");
        error.status = 404;
        return next(error);
    }

    try {
        const vendor = await getVendorProfile(vendorId);
        const reviews = await getVisibleSellerReviews(vendorId);
        const listings = await getVendorListings(vendorId);
        const reviewableOrder = req.user
            ? await getReviewableOrder(req.user.id, vendorId)
            : null;

        if (!vendor) {
            const error = new Error("Vendor not found");
            error.status = 404;
            return next(error);
        }

        return res.render("vendor/details", {
            title: `${vendor.name} - Vendor Profile`,
            vendor,
            reviews,
            listings,
            canReview: Boolean(reviewableOrder),
            reviewOrderId: reviewableOrder?.order_id || null
        });
    } catch (error) {
        return next(error);
    }

};

const processSellerReview = async (req, res, next) => {
    const vendorId = Number.parseInt(req.params.vendorId, 10);
    const orderId = Number.parseInt(req.body.orderId, 10);
    const rating = Number.parseInt(req.body.rating, 10);
    const comment = req.body.comment?.trim();

    if (
        !Number.isInteger(vendorId) ||
        vendorId < 1 ||
        !Number.isInteger(orderId) ||
        orderId < 1 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        !comment
    ) {
        req.flash("error", "Please provide a valid rating and review.");
        return res.redirect(`/vendors/${vendorId}`);
    }

    try {
        const review = await createSellerReview(
            req.user.id,
            vendorId,
            orderId,
            rating,
            comment
        );

        if (!review) {
            req.flash(
                "error",
                "You cannot review this vendor with that order."
            );
            return res.redirect(`/vendors/${vendorId}`);
        }

        req.flash(
            "success",
            "Your review was submitted for admin approval."
        );
        return res.redirect(`/vendors/${vendorId}`);
    } catch (error) {
        return next(error);
    }
};

const processReviewUpdate = async (req, res, next) => {
    const vendorId = Number.parseInt(req.params.vendorId, 10);
    const reviewId = Number.parseInt(req.params.reviewId, 10);
    const rating = Number.parseInt(req.body.rating, 10);
    const comment = req.body.comment?.trim();

    if (
        !Number.isInteger(vendorId) ||
        vendorId < 1 ||
        !Number.isInteger(reviewId) ||
        reviewId < 1 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        !comment
    ) {
        req.flash("error", "Please provide a valid review.");
        return res.redirect(`/vendors/${vendorId}`);
    }

    try {
        const updatedReview = await updateSellerReview(
            reviewId,
            req.user.id,
            rating,
            comment
        );

        if (!updatedReview) {
            req.flash(
                "error",
                "You cannot edit that review."
            );
            return res.redirect(`/vendors/${vendorId}`);
        }

        req.flash(
            "success",
            "Your review was updated and sent for approval."
        );

        return res.redirect(`/vendors/${vendorId}`);
    } catch (error) {
        return next(error);
    }
};

const processReviewDelete = async (req, res, next) => {
    const vendorId = Number.parseInt(req.params.vendorId, 10);
    const reviewId = Number.parseInt(req.params.reviewId, 10);

    if (
        !Number.isInteger(vendorId) ||
        vendorId < 1 ||
        !Number.isInteger(reviewId) ||
        reviewId < 1
    ) {
        req.flash("error", "Invalid review request");
        return res.redirect(`/vendors/${vendorId}`);
    }

    try {
        const deletedReview = await deleteReview(vendorId, reviewId, req.user.id);
        if (!deletedReview) {
            req.flash("error", "You cannot delete this review");
            return res.redirect(`/vendors/${vendorId}`);
        }
        req.flash("success", "Successfully deleted review");
        return res.redirect(`/vendors/${vendorId}`);
    } catch (error) {
        return next(error);
    }
}

export {
    vendorDashboard,
    createVendorListing,
    updateVendorInventory,
    updateVendorFulfillment,
    showVendorProfile,
    processSellerReview,
    processReviewUpdate,
    processReviewDelete
};
