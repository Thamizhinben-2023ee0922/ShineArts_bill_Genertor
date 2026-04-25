// routes/authRoutes.js
const express = require("express");
const r = express.Router();
const { login, getMe } = require("../controllers/authController");
const { protect } = require("../middleware/auth");
r.post("/login", login);
r.get("/me", protect, getMe);
module.exports = r;
