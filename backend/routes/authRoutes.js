
const express = require("express");

const router = express.Router();

const {
    registerUser,
    loginUser
} = require("../controllers/authController");

// Customer registration
router.post("/register", registerUser);

// Customer login
router.post("/login", loginUser);

module.exports = router;
