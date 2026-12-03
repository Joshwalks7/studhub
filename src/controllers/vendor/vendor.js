import {
    createListing,
    getVendorDashboard,
    updateFulfillmentStatus,
    updateListingInventory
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
        return res.status(400).send("Invalid listing information");
    }

    try {
        await createListing(req.user.id, {
            listingName: req.body.listingName.trim(),
            description: req.body.description.trim(),
            price,
            condition: req.body.condition.trim(),
            completionPercent,
            quantityAvailable,
            imageUrl: req.body.imageUrl.trim()
        });

        return res.redirect("/vendor/dashboard");
    } catch (error) {
        return next(error);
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
        return res.status(400).send("Invalid listing or inventory quantity");
    }

    try {
        const listing = await updateListingInventory(
            req.user.id,
            listingId,
            quantityAvailable
        );

        if (!listing) {
            return res.status(404).send("Listing not found");
        }

        return res.redirect("/vendor/dashboard");
    } catch (error) {
        return next(error);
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
        return res.status(400).send("Invalid order item or fulfillment status");
    }

    try {
        const orderItem = await updateFulfillmentStatus(
            req.user.id,
            orderItemId,
            req.body.fulfillmentStatus
        );

        if (!orderItem) {
            return res.status(404).send("Order item not found");
        }

        return res.redirect("/vendor/dashboard");
    } catch (error) {
        return next(error);
    }
};

export {
    vendorDashboard,
    createVendorListing,
    updateVendorInventory,
    updateVendorFulfillment
};
