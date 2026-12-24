
const express = require("express");

const router = express.Router();

const authenticateToken = require("../middleware/authMiddleware");
const authorizeAdmin = require("../middleware/authorizeAdmin");

const {
    createOrder,
    getOrders,
    getAllOrders,
    getOrderDetails,
    updateOrderStatus
} = require("../controllers/orderController");

// All order routes require authentication
router.use(authenticateToken);

// CUSTOMER ROUTES

// Retrieve logged-in customer's order history
router.get("/", getOrders);

// Create a new order
router.post("/", createOrder);


// ADMIN ROUTES

// All routes below require administrator privileges
router.use("/admin", authorizeAdmin);

// Retrieve all customer orders
router.get("/admin/all", getAllOrders);

// Retrieve details of one order
router.get("/admin/:id", getOrderDetails);

// Update an order's status
router.patch("/admin/:id/status", updateOrderStatus);

module.exports = router;
