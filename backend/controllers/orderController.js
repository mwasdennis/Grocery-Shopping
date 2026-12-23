
const db = require("../database");

// CREATE CASH ON DELIVERY ORDER

const createOrder = async (req, res) => {

    let connection;
    let transactionStarted = false;

    try {

        const userId = req.user.userId;
        const { delivery_address } = req.body;

        // Validate delivery address
        if (
            !delivery_address ||
            typeof delivery_address !== "string" ||
            !delivery_address.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a delivery address."
            });
        }

        if (delivery_address.trim().length > 255) {
            return res.status(400).json({
                success: false,
                message: "Delivery address must not exceed 255 characters."
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();
        transactionStarted = true;

        // 1. Find and lock the customer's active cart
        const [carts] = await connection.query(
            `SELECT cart_id
             FROM carts
             WHERE user_id = ?
             AND status = 'active'
             ORDER BY cart_id DESC
             LIMIT 1
             FOR UPDATE`,
            [userId]
        );

        if (carts.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Your shopping cart is empty."
            });
        }

        const cartId = carts[0].cart_id;

        // 2. Retrieve and lock cart products
        const [items] = await connection.query(
            `SELECT
                ci.product_id,
                ci.quantity,
                p.product_name,
                p.price,
                p.stock_quantity,
                p.is_active
             FROM cart_items ci
             INNER JOIN products p
                ON ci.product_id = p.product_id
             WHERE ci.cart_id = ?
             FOR UPDATE`,
            [cartId]
        );

        if (items.length === 0) {
            await connection.rollback();
            transactionStarted = false;

            return res.status(400).json({
                success: false,
                message: "Your shopping cart is empty."
            });
        }

        // 3. Validate stock and calculate order total
        let totalCents = 0;

        for (const item of items) {

            if (Number(item.is_active) !== 1) {
                throw new Error(
                    `${item.product_name} is no longer available.`
                );
            }

            if (Number(item.stock_quantity) < Number(item.quantity)) {
                throw new Error(
                    `Insufficient stock for ${item.product_name}.`
                );
            }

            const priceCents = Math.round(
                Number(item.price) * 100
            );

            totalCents += priceCents * Number(item.quantity);
        }

        const totalAmount = Number(
            (totalCents / 100).toFixed(2)
        );

        // 4. Create the order
        const [orderResult] = await connection.query(
            `INSERT INTO orders
                (user_id, total_amount, order_status,
                 payment_method, payment_status, delivery_address)
             VALUES (?, ?, 'pending', 'cash', 'unpaid', ?)`,
            [
                userId,
                totalAmount,
                delivery_address.trim()
            ]
        );

        const orderId = orderResult.insertId;

        // 5. Save individual order products
        for (const item of items) {

            await connection.query(
                `INSERT INTO order_items
                    (order_id, product_id, quantity, unit_price)
                 VALUES (?, ?, ?, ?)`,
                [
                    orderId,
                    item.product_id,
                    item.quantity,
                    item.price
                ]
            );

            // 6. Deduct purchased quantity from stock
            await connection.query(
                `UPDATE products
                 SET stock_quantity = stock_quantity - ?
                 WHERE product_id = ?`,
                [
                    item.quantity,
                    item.product_id
                ]
            );

        }

        // 7. Mark the cart as converted
        await connection.query(
            `UPDATE carts
             SET status = 'converted'
             WHERE cart_id = ?`,
            [cartId]
        );

        // 8. Commit the transaction
        await connection.commit();
        transactionStarted = false;

        return res.status(201).json({
            success: true,
            message: "Order placed successfully. Payment will be made on delivery.",
            order: {
                order_id: orderId,
                total_amount: totalAmount,
                payment_method: "cash",
                payment_status: "unpaid",
                order_status: "pending",
                delivery_address: delivery_address.trim()
            }
        });

    } catch (error) {

        if (connection && transactionStarted) {
            await connection.rollback();
        }

        console.error("Order creation error:", error.message);

        return res.status(500).json({
            success: false,
            message: error.message || "Unable to place your order."
        });

    } finally {

        if (connection) {
            connection.release();
        }

    }

};

module.exports = {
    createOrder
};
