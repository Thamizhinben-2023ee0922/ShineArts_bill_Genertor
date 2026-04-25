const express = require("express");
const r       = express.Router();
const ctrl    = require("../controllers/wallController");
const { protect, authorize, JWT_SECRET } = require("../middleware/auth");
const upload  = require("../middleware/upload");
const jwt     = require("jsonwebtoken");
const User    = require("../models/User");

// Token from header OR query param (for file downloads)
async function flexProtect(req, res, next) {
  let token = null;
  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) token = header.split(" ")[1];
  else if (req.query.token) token = req.query.token;
  if (!token) return res.status(401).json({ success: false, error: "Not authenticated" });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user || !req.user.isActive)
      return res.status(401).json({ success: false, error: "User not found" });
    next();
  } catch {
    res.status(401).json({ success: false, error: "Invalid token" });
  }
}

// Wrap multer to catch upload errors gracefully and return JSON
function uploadSingle(field) {
  return (req, res, next) => {
    upload.single(field)(req, res, (err) => {
      if (err) {
        console.error("Upload error:", err?.message || err);
        return res.status(400).json({ success: false, error: `Upload failed: ${err?.message || err}` });
      }
      next();
    });
  };
}

// Download uses its own auth (supports token in query param for window.open)
r.get("/download", flexProtect, ctrl.downloadExcel);

r.use(protect);

r.get("/stats",  ctrl.getStats);
r.get("/rates",  ctrl.getRates);
r.put("/rates",  authorize("admin"), ctrl.updateRates);
r.get("/",       ctrl.getWalls);
r.post("/",      uploadSingle("image"), ctrl.createWall);
r.put("/:id",    uploadSingle("image"), ctrl.updateWall);
r.delete("/:id", authorize("admin"), ctrl.deleteWall);

module.exports = r;
