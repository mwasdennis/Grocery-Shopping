const express = require("express");

const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");

const {
    createOrder
} = require("../controllers/orderController");

// Protect all order routes
router.use(authenticateToken);

// Create a new order
router.post("/", createOrder);

module.exports = router;