require("dotenv").config();
const express  = require("express");
const mongoose = require("mongoose");
const path     = require("path");

const authRoutes = require("./routes/authRoutes");
const wallRoutes = require("./routes/wallRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

mongoose
  .connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/shinearts")
  .then(() => console.log("✅  MongoDB connected"))
  .catch((err) => console.error("❌  MongoDB error:", err));

app.use("/api/auth",  authRoutes);
app.use("/api/walls", wallRoutes);
app.use("/api/users", userRoutes);

app.get("*", (_req, res) =>
  res.sendFile(path.join(__dirname, "public", "index.html"))
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀  Shine Arts → http://localhost:${PORT}`));
