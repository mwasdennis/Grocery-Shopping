
const express = require("express");

const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");

const {
    createOrder,
    getOrders
} = require("../controllers/orderController");

// Protect all order routes
router.use(authenticateToken);

// Retrieve customer order history
router.get("/", getOrders);

// Create a new order
router.post("/", createOrder);

module.exports = router;
