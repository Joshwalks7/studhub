import { validateCart } from "../../models/cart/cart.js";
import { createOrder, getOrdersByBuyerId, getPastOrdersByBuyerId, getUserOrderHistory } from "../../models/orders/orders.js";

const ordersPage = async (req, res, next) => {
    try {
        const activeOrders = await getOrdersByBuyerId(req.user.id);
        const completedOrders = await getPastOrdersByBuyerId(req.user.id);
        const orderHistory = await getUserOrderHistory(req.user.id);

        return res.render("orders", {
            title: "Orders",
            activeOrders,
            completedOrders,
            orderHistory
        });
    } catch (error) {
        return next(error);
    }
};

const checkout = async (req, res, next) => {
    try {

        const validatedCart = await validateCart(req.session.cart);

        if (!validatedCart.valid) {
            req.flash("error", "Error processing checkout")
            return res.redirect("/cart");
        }

        await createOrder(req.user.id, validatedCart.items);

        req.session.cart = [];
        req.flash("success", "Your order was placed successfully!");
        return res.redirect("/orders");
    } catch (error) {
        req.flash("error", error.message);
        return res.redirect("/cart");
    }
};

export { ordersPage, checkout };
