//Creating a simple Express server for the Grocery Shopping Manager application

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./database");
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const cartRoutes = require("./routes/cartRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

// Welcome route
app.get("/", (req, res) => {
    res.send("Grocery Shopping Manager API is running!");
});

// Test MySQL connection
app.get("/api/db-test", async (req, res) => {
    try {
        const [result] = await db.query(
            "SELECT DATABASE() AS databaseName"
        );

        const [tables] = await db.query("SHOW TABLES");

        res.json({
            message: "MySQL connection successful!",
            database: result[0].databaseName,
            tables: tables.map(
                table => Object.values(table)[0]
            )
        });

    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            message: "Database connection failed",
            error: error.message
        });
    }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


