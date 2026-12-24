
const express = require("express");

const router = express.Router();

const {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
} = require("../controllers/productController");

const authenticateToken = require("../middleware/authMiddleware");
const authorizeAdmin = require("../middleware/authorizeAdmin");

// PUBLIC ROUTES

// GET all active products
router.get("/", getAllProducts);

// GET a single product
router.get("/:id", getProductById);

// ADMIN-ONLY ROUTES

// Add a product
router.post("/", authenticateToken, authorizeAdmin, createProduct);

// Update a product
router.put("/:id", authenticateToken, authorizeAdmin, updateProduct);

// Soft-delete a product
router.delete("/:id", authenticateToken, authorizeAdmin, deleteProduct);

module.exports = router;
