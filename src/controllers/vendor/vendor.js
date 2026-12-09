import {
    createListing,
    getVendorDashboard,
    updateFulfillmentStatus,
    updateListingInventory,
    getVendorListings,
    getVisibleSellerReviews,
    getVendorProfile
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
        return res.status(404).send("Vendor not found");
    }

    try {
        const vendor = await getVendorProfile(vendorId);
        const reviews = await getVisibleSellerReviews(vendorId);
        const listings = await getVendorListings(vendorId);

        if (!vendor) {
            return res.status(404).send("Vendor not found");
        }

        return res.render("vendor/details", {
            title: `${vendor.name} - Vendor Profile`,
            vendor,
            reviews,
            listings
        });
    } catch (error) {
        return next(error);
    }

};

export {
    vendorDashboard,
    createVendorListing,
    updateVendorInventory,
    updateVendorFulfillment,
    showVendorProfile
};
