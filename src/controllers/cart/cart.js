import { addItemToCart, getCartDetails } from "../../models/cart/cart.js";

const cartPage = async (req, res, next) => {
    try {
        const cartDetails = await getCartDetails(req.session);

        res.render("cart", {
            title: "Cart",
            cart: cartDetails.cart,
            subtotal: cartDetails.subtotal,
            salesTax: cartDetails.salesTax,
            shipping: cartDetails.shipping,
            total: cartDetails.total
        });
    } catch (error) {
        return next(error);
    }
};

const addToCart = async (req, res, next) => {
    const listingId = Number.parseInt(req.body.listingId, 10);
    const quantity = Number.parseInt(req.body.quantity, 10);

    if (!Number.isInteger(listingId) || !Number.isInteger(quantity) || quantity < 1) {
        req.flash("error", "Quantity or listing is invalid");
        return res.redirect("/cart");
    }

    try {
        const cartResult = await addItemToCart(req.session, listingId, quantity);

        if (!cartResult.success) {
            if (cartResult.reason === "insufficient_quantity") {
                req.flash(
                    "error",
                    `Only ${cartResult.available} of this listing are available.`
                );
            } else {
                req.flash("error", "This listing is no longer available.");
            }

            return res.redirect("/cart");
        }
        req.flash("success", "Item added to your cart");
        return res.redirect("/cart");
    } catch (error) {
        return next(error);
    }
};

export { cartPage, addToCart };
