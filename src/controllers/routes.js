import { Router } from "express";
import { cartPage, addToCart } from "./cart/cart.js";
import { productsPage, listingDetailPage } from "./products/products.js";
import { ordersPage, checkout } from "./orders/orders.js";
import { homePage } from "./index.js";
import { setTestBuyer } from "./dev.js";
import { requireLogin, requireRole } from "../middleware/auth.js";
import { loginValidation, registrationValidation } from "../middleware/validation/forms.js";
import { showLoginForm, processLogin, processLogout } from "./forms/login.js";
import {
    createVendorListing,
    updateVendorFulfillment,
    updateVendorInventory,
    vendorDashboard,
    showVendorProfile
} from "./vendor/vendor.js";
import {
    showRegistrationForm,
    processRegistration
} from "./forms/registration.js";
import { standardDashboard, processSellerApplication } from "./standUser/standUser.js";
import { 
    adminDashboard,
    processApplication
 } from "./admin/admin.js";

const router = Router();

router.use('/products', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/products.css">');
    next();
});
router.use('/orders', (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/orders.css">');
    next();
});
router.use("/cart", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/cart.css">');
    next();
});
router.use("/register", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/form.css">');
    next();
});
router.use("/login", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/form.css">');
    next();
});
router.use("/dashboard", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/dashboard.css">');
    next();
});
router.use("/vendor/dashboard", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/vendor.css">');
    next();
})
router.use("/admin", (req, res, next) => {
    res.addStyle('<link rel="stylesheet" href="/css/admin.css">');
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

// vendor routes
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

// admin routes
router.get(
    "/admin", 
    requireLogin, 
    requireRole("admin"), 
    adminDashboard
);
router.post(
    "/admin/applications/:applicationId/status",
    requireLogin,
    requireRole("admin"),
    processApplication
)

// vendor details routes
router.get(
    "/vendors/:vendorId",
    showVendorProfile
)

// registration routes
router.get("/register", showRegistrationForm);
router.post(
    "/register", 
    registrationValidation, 
    processRegistration
);

//login routes
router.get('/login', showLoginForm);
router.post('/login', loginValidation, processLogin);

router.get('/logout', processLogout);

router.get('/dashboard', requireLogin, standardDashboard);
router.post('/dashboard', requireLogin, processSellerApplication)

export default router;
