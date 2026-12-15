
const db = require("../database");

// 1. GET ALL PRODUCTS
const getAllProducts = async (req, res) => {
    try {
        const [products] = await db.query(
    `SELECT
        p.*,
        c.category_name
     FROM products p
     LEFT JOIN categories c
        ON p.category_id = c.category_id
     WHERE p.is_active = 1
     ORDER BY p.created_at DESC`
);

        res.status(200).json({
            success: true,
            count: products.length,
            products
        });

    } catch (error) {
        console.error("Error fetching products:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve products"
        });
    }
};


// 2. GET A SINGLE PRODUCT
const getProductById = async (req, res) => {
    try {
        const { id } = req.params;

       const [products] = await db.query(
    `SELECT
        p.*,
        c.category_name
     FROM products p
     LEFT JOIN categories c
        ON p.category_id = c.category_id
     WHERE p.product_id = ? AND p.is_active = 1`,
    [id]
);

        if (products.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            product: products[0]
        });

    } catch (error) {
        console.error("Error fetching product:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to retrieve product"
        });
    }
};


// 3. ADD A NEW PRODUCT
const createProduct = async (req, res) => {
    try {
        const {
            category_id,
            product_name,
            sku,
            description,
            price,
            stock_quantity,
            image_url
        } = req.body;

        // Validate required fields
        if (
            category_id == null ||
            !product_name?.trim() ||
            price == null
        ) {
            return res.status(400).json({
                success: false,
                message: "Category, product name and price are required"
            });
        }

        // Validate numerical values
        if (
            !Number.isInteger(Number(category_id)) ||
            Number(category_id) <= 0 ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0 ||
            (stock_quantity != null &&
                (!Number.isInteger(Number(stock_quantity)) ||
                Number(stock_quantity) < 0))
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid category, price or stock quantity"
            });
        }

        const [result] = await db.query(
            `INSERT INTO products
            (category_id, product_name, sku, description,
             price, stock_quantity, image_url)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                Number(category_id),
                product_name.trim(),
                sku || null,
                description || null,
                Number(price),
                stock_quantity == null ? 0 : Number(stock_quantity),
                image_url || null
            ]
        );

        res.status(201).json({
            success: true,
            message: "Product added successfully",
            product_id: result.insertId
        });

    } catch (error) {
        console.error("Error adding product:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Product name or SKU already exists"
            });
        }

        if (error.code === "ER_NO_REFERENCED_ROW_2") {
            return res.status(400).json({
                success: false,
                message: "The selected category does not exist"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to add product"
        });
    }
};


// 4. UPDATE AN EXISTING PRODUCT

const updateProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const allowedFields = [
            "category_id",
            "product_name",
            "sku",
            "description",
            "price",
            "stock_quantity",
            "image_url"
        ];

        const updates = [];
        const values = [];

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                let value = req.body[field];

                if (field === "category_id") {
                    value = Number(value);
                    if (!Number.isInteger(value) || value <= 0) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid category ID"
                        });
                    }
                }

                if (field === "product_name") {
                    if (typeof value !== "string" || !value.trim()) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid product name"
                        });
                    }
                    value = value.trim();
                }

                if (field === "price") {
                    value = Number(value);
                    if (!Number.isFinite(value) || value < 0) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid price"
                        });
                    }
                }

                if (field === "stock_quantity") {
                    value = Number(value);
                    if (!Number.isInteger(value) || value < 0) {
                        return res.status(400).json({
                            success: false,
                            message: "Invalid stock quantity"
                        });
                    }
                }

                updates.push(`${field} = ?`);
                values.push(value);
            }
        }

        if (updates.length === 0) {
            return res.status(400).json({
                success: false,
                message: "No fields provided for update"
            });
        }

        const [result] = await db.query(
            `UPDATE products
             SET ${updates.join(", ")}
             WHERE product_id = ? AND is_active = 1`,
            [...values, id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found or no changes made"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product updated successfully"
        });

    } catch (error) {
        console.error("Error updating product:", error.message);

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Product name or SKU already exists"
            });
        }

        res.status(500).json({
            success: false,
            message: "Failed to update product"
        });
    }
};



// 5. DELETE A PRODUCT (SOFT DELETE)
const deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;

        const [result] = await db.query(
            "UPDATE products SET is_active = 0 WHERE product_id = ? AND is_active = 1",
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Product not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Product deleted successfully"
        });

    } catch (error) {
        console.error("Error deleting product:", error.message);

        res.status(500).json({
            success: false,
            message: "Failed to delete product"
        });
    }
};


// EXPORT CONTROLLER FUNCTIONS
module.exports = {
    getAllProducts,
    getProductById,
    createProduct,
    updateProduct,
    deleteProduct
};
