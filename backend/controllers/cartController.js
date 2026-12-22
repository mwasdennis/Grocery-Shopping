
const db = require("../database");

// Find the customer's active cart or create one
const getOrCreateCart = async (connection, userId) => {
    const [carts] = await connection.query(
        `SELECT cart_id
         FROM carts
         WHERE user_id = ? AND status = 'active'
         ORDER BY cart_id DESC
         LIMIT 1
         FOR UPDATE`,
        [userId]
    );

    if (carts.length > 0) {
        return carts[0].cart_id;
    }

    const [result] = await connection.query(
        "INSERT INTO carts (user_id, status) VALUES (?, 'active')",
        [userId]
    );

    return result.insertId;
};


// GET customer's cart
const getCart = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [carts] = await db.query(
            `SELECT cart_id
             FROM carts
             WHERE user_id = ? AND status = 'active'
             ORDER BY cart_id DESC
             LIMIT 1`,
            [userId]
        );

        if (carts.length === 0) {
            return res.json({
                success: true,
                items: [],
                subtotal: 0
            });
        }

        const cartId = carts[0].cart_id;

        const [items] = await db.query(
            `SELECT
                ci.cart_item_id,
                ci.product_id,
                ci.quantity,
                p.product_name,
                p.price,
                p.stock_quantity,
                p.image_url,
                (ci.quantity * p.price) AS item_total
             FROM cart_items ci
             INNER JOIN products p
                ON ci.product_id = p.product_id
             WHERE ci.cart_id = ?`,
            [cartId]
        );

        const subtotal = items.reduce(
            (total, item) => total + Number(item.item_total),
            0
        );

        res.json({
            success: true,
            cart_id: cartId,
            items,
            subtotal: Number(subtotal.toFixed(2))
        });

    } catch (error) {
        console.error("Get cart error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not retrieve cart."
        });
    }
};


// ADD product to cart
const addToCart = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const userId = req.user.userId;
        const { product_id, quantity = 1 } = req.body;

        const productId = Number(product_id);
        const itemQuantity = Number(quantity);

        if (
            !Number.isSafeInteger(productId) ||
            productId <= 0 ||
            !Number.isSafeInteger(itemQuantity) ||
            itemQuantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Valid product ID and positive quantity are required."
            });
        }

        await connection.beginTransaction();

        // Check product availability and lock its row
        const [products] = await connection.query(
            `SELECT product_id, product_name, price, stock_quantity
             FROM products
             WHERE product_id = ? AND is_active = 1
             FOR UPDATE`,
            [productId]
        );

        if (products.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Product not found or unavailable."
            });
        }

        const product = products[0];

        const cartId = await getOrCreateCart(connection, userId);

        // Check whether product already exists in the cart
        const [existingItems] = await connection.query(
            `SELECT cart_item_id, quantity
             FROM cart_items
             WHERE cart_id = ? AND product_id = ?
             FOR UPDATE`,
            [cartId, productId]
        );

        const currentQuantity = existingItems.length > 0
            ? Number(existingItems[0].quantity)
            : 0;

        const newQuantity = currentQuantity + itemQuantity;

        if (newQuantity > Number(product.stock_quantity)) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `Only ${product.stock_quantity} units of ${product.product_name} are available.`,
            });
        }

        if (existingItems.length > 0) {
            await connection.query(
                `UPDATE cart_items
                 SET quantity = ?
                 WHERE cart_item_id = ?`,
                [newQuantity, existingItems[0].cart_item_id]
            );
        } else {
            await connection.query(
                `INSERT INTO cart_items
                 (cart_id, product_id, quantity)
                 VALUES (?, ?, ?)`,
                [cartId, productId, itemQuantity]
            );
        }

        await connection.commit();

        res.status(200).json({
            success: true,
            message: "Product added to cart.",
            cart_id: cartId,
            product_id: productId,
            quantity: newQuantity
        });

    } catch (error) {
        await connection.rollback();

        console.error("Add to cart error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not add product to cart."
        });

    } finally {
        connection.release();
    }
};


// UPDATE cart item quantity
const updateCartItem = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const userId = req.user.userId;
        const cartItemId = Number(req.params.cartItemId);
        const quantity = Number(req.body.quantity);

        if (
            !Number.isSafeInteger(cartItemId) ||
            cartItemId <= 0 ||
            !Number.isSafeInteger(quantity) ||
            quantity <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid cart item ID and positive quantity are required."
            });
        }

        await connection.beginTransaction();

        const [items] = await connection.query(
            `SELECT ci.cart_item_id, p.product_name,
                    p.stock_quantity
             FROM cart_items ci
             INNER JOIN carts c ON ci.cart_id = c.cart_id
             INNER JOIN products p ON ci.product_id = p.product_id
             WHERE ci.cart_item_id = ?
               AND c.user_id = ?
               AND c.status = 'active'
               AND p.is_active = 1
             FOR UPDATE`,
            [cartItemId, userId]
        );

        if (items.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        if (quantity > Number(items[0].stock_quantity)) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: `Only ${items[0].stock_quantity} units are available.`
            });
        }

        await connection.query(
            `UPDATE cart_items
             SET quantity = ?
             WHERE cart_item_id = ?`,
            [quantity, cartItemId]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "Cart quantity updated.",
            cart_item_id: cartItemId,
            quantity
        });

    } catch (error) {
        await connection.rollback();

        console.error("Update cart error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not update cart item."
        });

    } finally {
        connection.release();
    }
};


// REMOVE one item from cart
const removeCartItem = async (req, res) => {
    try {
        const userId = req.user.userId;
        const cartItemId = Number(req.params.cartItemId);

        if (!Number.isSafeInteger(cartItemId) || cartItemId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid cart item ID."
            });
        }

        const [result] = await db.query(
            `DELETE ci FROM cart_items ci
             INNER JOIN carts c ON ci.cart_id = c.cart_id
             WHERE ci.cart_item_id = ?
               AND c.user_id = ?
               AND c.status = 'active'`,
            [cartItemId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Cart item not found."
            });
        }

        res.json({
            success: true,
            message: "Product removed from cart."
        });

    } catch (error) {
        console.error("Remove cart item error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not remove cart item."
        });
    }
};


// CLEAR customer's cart
const clearCart = async (req, res) => {
    try {
        const userId = req.user.userId;

        const [result] = await db.query(
            `DELETE ci FROM cart_items ci
             INNER JOIN carts c ON ci.cart_id = c.cart_id
             WHERE c.user_id = ?
               AND c.status = 'active'`,
            [userId]
        );

        res.json({
            success: true,
            message: "Cart cleared successfully.",
            removed_items: result.affectedRows
        });

    } catch (error) {
        console.error("Clear cart error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not clear cart."
        });
    }
};


module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart
};
