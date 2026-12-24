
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


// GET ALL ORDERS BELONGING TO THE LOGGED-IN CUSTOMER

const getOrders = async (req, res) => {

    try {

        const userId = req.user.userId;

        // Retrieve customer orders and their products
        const [rows] = await db.query(
            `SELECT
                o.order_id,
                o.total_amount,
                o.order_status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.order_date,

                oi.order_item_id,
                oi.product_id,
                oi.quantity,
                oi.unit_price,

                p.product_name,
                p.image_url

             FROM orders o

             LEFT JOIN order_items oi
                ON o.order_id = oi.order_id

             LEFT JOIN products p
                ON oi.product_id = p.product_id

             WHERE o.user_id = ?

             ORDER BY o.order_date DESC,
                      o.order_id DESC,
                      oi.order_item_id ASC`,
            [userId]
        );

        // Group products under their respective orders
        const ordersMap = new Map();

        for (const row of rows) {

            if (!ordersMap.has(row.order_id)) {

                ordersMap.set(row.order_id, {
                    order_id: row.order_id,
                    total_amount: row.total_amount,
                    order_status: row.order_status,
                    payment_method: row.payment_method,
                    payment_status: row.payment_status,
                    delivery_address: row.delivery_address,
                    order_date: row.order_date,
                    items: []
                });

            }

            // Add products if the order contains items
            if (row.order_item_id !== null) {

                const quantity = Number(row.quantity);
                const unitPrice = Number(row.unit_price);

                ordersMap.get(row.order_id).items.push({
                    order_item_id: row.order_item_id,
                    product_id: row.product_id,
                    product_name: row.product_name,
                    image_url: row.image_url,
                    quantity: quantity,
                    unit_price: unitPrice,
                    item_total: Number(
                        (quantity * unitPrice).toFixed(2)
                    )
                });

            }

        }

        const orders = Array.from(ordersMap.values());

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders: orders
        });

    } catch (error) {

        console.error("Fetch orders error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve your orders."
        });

    }

};


// ADMIN: GET ALL CUSTOMER ORDERS

const getAllOrders = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
                o.order_id,
                o.user_id,
                u.full_name,
                u.email,
                o.total_amount,
                o.order_status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.order_date,

                oi.order_item_id,
                oi.product_id,
                oi.quantity,
                oi.unit_price,

                p.product_name,
                p.image_url

             FROM orders o

             INNER JOIN users u
                ON o.user_id = u.user_id

             LEFT JOIN order_items oi
                ON o.order_id = oi.order_id

             LEFT JOIN products p
                ON oi.product_id = p.product_id

             ORDER BY o.order_date DESC,
                      o.order_id DESC,
                      oi.order_item_id ASC`
        );

        const ordersMap = new Map();

        for (const row of rows) {
            if (!ordersMap.has(row.order_id)) {
                ordersMap.set(row.order_id, {
                    order_id: row.order_id,
                    user_id: row.user_id,
                    customer_name: row.full_name,
                    customer_email: row.email,
                    total_amount: Number(row.total_amount),
                    order_status: row.order_status,
                    payment_method: row.payment_method,
                    payment_status: row.payment_status,
                    delivery_address: row.delivery_address,
                    order_date: row.order_date,
                    items: []
                });
            }

            if (row.order_item_id !== null) {
                const quantity = Number(row.quantity);
                const unitPrice = Number(row.unit_price);

                ordersMap.get(row.order_id).items.push({
                    order_item_id: row.order_item_id,
                    product_id: row.product_id,
                    product_name: row.product_name,
                    image_url: row.image_url,
                    quantity,
                    unit_price: unitPrice,
                    item_total: Number(
                        (quantity * unitPrice).toFixed(2)
                    )
                });
            }
        }

        const orders = Array.from(ordersMap.values());

        return res.status(200).json({
            success: true,
            count: orders.length,
            orders
        });

    } catch (error) {
        console.error("Admin fetch orders error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve all orders."
        });
    }
};


// ADMIN: GET DETAILS OF ONE ORDER

const getOrderDetails = async (req, res) => {
    try {
        const orderId = Number(req.params.id);

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        const [rows] = await db.query(
            `SELECT
                o.order_id,
                o.user_id,
                u.full_name,
                u.email,
                u.phone,
                o.total_amount,
                o.order_status,
                o.payment_method,
                o.payment_status,
                o.delivery_address,
                o.order_date,

                oi.order_item_id,
                oi.product_id,
                oi.quantity,
                oi.unit_price,

                p.product_name,
                p.image_url

             FROM orders o

             INNER JOIN users u
                ON o.user_id = u.user_id

             LEFT JOIN order_items oi
                ON o.order_id = oi.order_id

             LEFT JOIN products p
                ON oi.product_id = p.product_id

             WHERE o.order_id = ?

             ORDER BY oi.order_item_id ASC`,
            [orderId]
        );

        if (rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        const firstRow = rows[0];

        const order = {
            order_id: firstRow.order_id,
            user_id: firstRow.user_id,
            customer_name: firstRow.full_name,
            customer_email: firstRow.email,
            customer_phone: firstRow.phone,
            total_amount: Number(firstRow.total_amount),
            order_status: firstRow.order_status,
            payment_method: firstRow.payment_method,
            payment_status: firstRow.payment_status,
            delivery_address: firstRow.delivery_address,
            order_date: firstRow.order_date,
            items: []
        };

        for (const row of rows) {
            if (row.order_item_id !== null) {
                const quantity = Number(row.quantity);
                const unitPrice = Number(row.unit_price);

                order.items.push({
                    order_item_id: row.order_item_id,
                    product_id: row.product_id,
                    product_name: row.product_name,
                    image_url: row.image_url,
                    quantity,
                    unit_price: unitPrice,
                    item_total: Number(
                        (quantity * unitPrice).toFixed(2)
                    )
                });
            }
        }

        return res.status(200).json({
            success: true,
            order
        });

    } catch (error) {
        console.error("Admin order details error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve order details."
        });
    }
};


// ADMIN: UPDATE ORDER STATUS

const updateOrderStatus = async (req, res) => {
    try {
        const orderId = Number(req.params.id);
        const { order_status } = req.body;

        const allowedStatuses = [
            "pending",
            "processing",
            "completed",
            "cancelled"
        ];

        if (!Number.isInteger(orderId) || orderId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID."
            });
        }

        if (!allowedStatuses.includes(order_status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order status."
            });
        }

        const [existingOrders] = await db.query(
            "SELECT order_id FROM orders WHERE order_id = ?",
            [orderId]
        );

        if (existingOrders.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Order not found."
            });
        }

        await db.query(
            `UPDATE orders
             SET order_status = ?
             WHERE order_id = ?`,
            [order_status, orderId]
        );

        return res.status(200).json({
            success: true,
            message: "Order status updated successfully.",
            order_id: orderId,
            order_status
        });

    } catch (error) {
        console.error("Admin update order status error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to update order status."
        });
    }
};


module.exports = {
    createOrder,
    getOrders,
    getAllOrders,
    getOrderDetails,
    updateOrderStatus
};
