const wallService = require("../services/wallService");
const { generateWallsExcel } = require("../services/excelService");

// Returns the image reference to store — full URL for Cloudinary, filename for local
function imageRef(file) {
  if (!file) return null;
  return file.path || file.filename; // Cloudinary sets .path (full URL); local disk sets .filename
}

// Attempt to delete old image from Cloudinary (safe — won't crash if not Cloudinary)
async function tryDeleteCloudinary(imageStr) {
  if (!imageStr || !imageStr.startsWith("http")) return;
  try {
    const cloudinary = require("cloudinary").v2;
    const publicId = imageStr.split("/").slice(-2).join("/").replace(/\.[^/.]+$/, "");
    await cloudinary.uploader.destroy(publicId);
  } catch {}
}

async function getWalls(req, res) {
  try {
    const walls = await wallService.getAllWalls(req.query);
    res.json({ success: true, count: walls.length, data: walls });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function createWall(req, res) {
  try {
    let data = { ...req.body, createdBy: req.user._id };
    if (typeof data.measurements === "string") data.measurements = JSON.parse(data.measurements);
    const ref = imageRef(req.file);
    if (ref) data.image = ref;
    const wall = await wallService.createWall(data);
    res.status(201).json({ success: true, data: wall });
  } catch (err) {
    console.error("createWall error:", err?.message || err);
    res.status(400).json({ success: false, error: err?.message || String(err) });
  }
}

async function updateWall(req, res) {
  try {
    let data = { ...req.body };
    if (typeof data.measurements === "string") data.measurements = JSON.parse(data.measurements);
    if (req.file) {
      const old = await require("../models/Wall").findById(req.params.id);
      if (old?.image) await tryDeleteCloudinary(old.image);
      data.image = imageRef(req.file);
    }
    const wall = await wallService.updateWall(req.params.id, data);
    if (!wall) return res.status(404).json({ success: false, error: "Wall not found" });
    res.json({ success: true, data: wall });
  } catch (err) {
    console.error("updateWall error:", err);
    res.status(400).json({ success: false, error: err.message });
  }
}

async function deleteWall(req, res) {
  try {
    const wall = await wallService.deleteWall(req.params.id);
    if (!wall) return res.status(404).json({ success: false, error: "Wall not found" });
    if (wall.image) await tryDeleteCloudinary(wall.image);
    res.json({ success: true, message: "Wall deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getStats(req, res) {
  try {
    const stats = await wallService.getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function downloadExcel(req, res) {
  try {
    const walls    = await wallService.getAllWalls(req.query);
    const rates    = await wallService.getRates();
    const workbook = await generateWallsExcel(walls, rates);
    const filename = `shine_arts_bill_${new Date().toISOString().split("T")[0]}.xlsx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getRates(req, res) {
  try {
    const rates = await wallService.getRates();
    res.json({ success: true, data: rates });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function updateRates(req, res) {
  try {
    const { low, high } = req.body;
    if (!low || !high) return res.status(400).json({ success: false, error: "Both low and high rates required" });
    const rates = await wallService.updateRates(Number(low), Number(high));
    res.json({ success: true, data: rates, message: "Rates updated and all wall amounts recalculated" });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
}

module.exports = { getWalls, createWall, updateWall, deleteWall, getStats, downloadExcel, getRates, updateRates };
