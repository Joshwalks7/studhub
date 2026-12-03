import { Router } from "express";
import { cartPage, addToCart } from "./cart/cart.js";
import { productsPage, listingDetailPage } from "./products/products.js";
import { ordersPage, checkout } from "./orders/orders.js";
import { homePage } from "./index.js";
import { setTestBuyer } from "./dev.js";
import { requireLogin, requireRole } from "../middleware/auth.js";
import {
    createVendorListing,
    updateVendorFulfillment,
    updateVendorInventory,
    vendorDashboard
} from "./vendor/vendor.js";

const router = Router();

router.use('/products', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/products.css">');
    next();
});
router.use('/orders', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/orders.css">');
    next();
})
router.use("/cart", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/cart.css">');
    next();
})

router.get("/", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/home.css">');
    next();
}, homePage);
router.get("/products", productsPage);
router.get("/products/:listingId", listingDetailPage);
router.get("/cart", cartPage);
router.post("/cart", addToCart);
router.get("/orders", requireLogin, ordersPage);
router.post("/orders", requireLogin, checkout);
router.get("/dev/login", setTestBuyer);
router.get(
    "/vendor/dashboard",
    requireLogin,
    requireRole("vendor"),
    vendorDashboard
);
router.post(
    "/vendor/listings",
    requireLogin,
    requireRole("vendor"),
    createVendorListing
);
router.post(
    "/vendor/listings/:listingId/inventory",
    requireLogin,
    requireRole("vendor"),
    updateVendorInventory
);
router.post(
    "/vendor/order-items/:orderItemId/fulfillment",
    requireLogin,
    requireRole("vendor"),
    updateVendorFulfillment
);

export default router;
