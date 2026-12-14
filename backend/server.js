//Creating a simple Express server for the Grocery Shopping Manager application
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express(); // Create an instance of the Express application

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000; // Use the PORT from environment variables or default to 3000

app.get('/', (req, res) => {
    res.send('Welcome to Grocery Shopping Manager API!');
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
