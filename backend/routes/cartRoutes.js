
const express = require("express");

const router = express.Router();

// Import authentication middleware
const authenticateToken = require("../middleware/authMiddleware");

// Import cart controller functions
const {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
} = require("../controllers/cartController");

// Protect all cart routes
router.use(authenticateToken);

// GET customer's cart
router.get("/", getCart);

// ADD product to cart
router.post("/add", addToCart);

// UPDATE cart item quantity
router.put("/item/:cartItemId", updateCartItem);

// REMOVE one cart item
router.delete("/item/:cartItemId", removeCartItem);

// CLEAR entire cart
router.delete("/clear", clearCart);

module.exports = router;
