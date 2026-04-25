const Wall     = require("../models/Wall");
const Settings = require("../models/Settings");

// Get rates from DB, fallback to defaults
async function getRates() {
  const [lowDoc, highDoc] = await Promise.all([
    Settings.findOne({ key: "low_wall_rate" }),
    Settings.findOne({ key: "high_wall_rate" }),
  ]);
  return {
    low:  lowDoc  ? Number(lowDoc.value)  : 13,
    high: highDoc ? Number(highDoc.value) : 16,
  };
}

// Recompute totals from measurements + current rates
function computeTotals(measurements, rates) {
  let low = 0, high = 0;
  for (const m of measurements) {
    const sqft = m.sq_ft; // already signed (negative for "less")
    if (m.wall_side === "low" || m.wall_side === "steps" || m.wall_side === "pillar") {
      low += sqft;
    } else if (m.wall_side === "high") {
      high += sqft;
    }
  }
  const total  = low + high;
  const amount = (low * rates.low) + (high * rates.high);
  return { low_wall_sqft: low, high_wall_sqft: high, total_sqft: total, amount };
}

function buildQuery(filters = {}) {
  const q = {};
  if (filters.site_no)    q.site_no    = { $regex: filters.site_no, $options: "i" };
  if (filters.owner_name) q.owner_name = { $regex: filters.owner_name, $options: "i" };
  if (filters.location)   q.location   = { $regex: filters.location, $options: "i" };
  if (filters.startDate || filters.endDate) {
    q.date = {};
    if (filters.startDate) q.date.$gte = new Date(filters.startDate);
    if (filters.endDate)   q.date.$lte = new Date(filters.endDate);
  }
  return q;
}

function serialize(w) {
  return {
    id:             w._id,
    site_no:        w.site_no,
    owner_name:     w.owner_name,
    owner_address:  w.owner_address,
    owner_phone:    w.owner_phone,
    location:       w.location,
    date:           w.date.toISOString().split("T")[0],
    measurements:   w.measurements,
    low_wall_sqft:  w.low_wall_sqft,
    high_wall_sqft: w.high_wall_sqft,
    total_sqft:     w.total_sqft,
    amount:         w.amount,
    rent_given:     w.rent_given || 0,
    image:          w.image || "",
    createdAt:      w.createdAt,
  };
}

async function getAllWalls(filters = {}) {
  const walls = await Wall.find(buildQuery(filters)).sort({ site_no: 1 });
  return walls.map(serialize);
}

async function createWall(data) {
  const rates    = await getRates();
  const totals   = computeTotals(data.measurements || [], rates);
  const wall     = new Wall({ ...data, ...totals });
  await wall.save();
  return serialize(wall);
}

async function updateWall(id, data) {
  const rates  = await getRates();
  const totals = computeTotals(data.measurements || [], rates);
  const wall   = await Wall.findByIdAndUpdate(
    id,
    { ...data, ...totals },
    { new: true, runValidators: true }
  );
  return wall ? serialize(wall) : null;
}

async function deleteWall(id) {
  return await Wall.findByIdAndDelete(id);
}

async function getDashboardStats() {
  const rates  = await getRates();
  const [total, amountAgg] = await Promise.all([
    Wall.countDocuments(),
    Wall.aggregate([{ $group: { _id: null, total: { $sum: "$amount" }, totalRent: { $sum: "$rent_given" } } }]),
  ]);
  return { total, totalAmount: amountAgg[0]?.total || 0, totalRent: amountAgg[0]?.totalRent || 0, rates };
}

async function updateRates(low, high) {
  await Promise.all([
    Settings.findOneAndUpdate({ key: "low_wall_rate" },  { value: low,  label: "Low Wall Rate (₹/sqft)"  }, { upsert: true, new: true }),
    Settings.findOneAndUpdate({ key: "high_wall_rate" }, { value: high, label: "High Wall Rate (₹/sqft)" }, { upsert: true, new: true }),
  ]);
  // Recompute all wall amounts with new rates
  const walls = await Wall.find({});
  for (const w of walls) {
    const totals = computeTotals(w.measurements, { low, high });
    await Wall.findByIdAndUpdate(w._id, totals);
  }
  return { low, high };
}

module.exports = { getAllWalls, createWall, updateWall, deleteWall, getDashboardStats, getRates, updateRates };
