const mongoose = require("mongoose");

// Each measurement row (like rows in the PDF)
const measurementSchema = new mongoose.Schema({
  type:      { type: String, enum: ["normal", "less"], default: "normal" },
  width:     { type: Number, required: true },
  height:    { type: Number, required: true },
  sq_ft:     { type: Number, required: true },
  wall_side: { type: String, enum: ["low", "high"], default: "low" },
}, { _id: false });

const wallSchema = new mongoose.Schema(
  {
    site_no:       { type: String, required: true, unique: true, trim: true },
    ad_company_name: { type: String, trim: true, default: "" },
    owner_name:    { type: String, required: true, trim: true },
    owner_address: { type: String, required: true, trim: true },
    owner_phone:   { type: String, required: true, trim: true },
    location:      { type: String, required: true, trim: true },
    date:          { type: Date, required: true },
    measurements:  { type: [measurementSchema], default: [] },
    low_wall_sqft: { type: Number, default: 0 },
    high_wall_sqft:{ type: Number, default: 0 },
    total_sqft:    { type: Number, default: 0 },
    amount:        { type: Number, default: 0 },
    rent_given:    { type: Number, default: 0 },
    image:         { type: String, default: "" },
    createdBy:     { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Wall", wallSchema);
