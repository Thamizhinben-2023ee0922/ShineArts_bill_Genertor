const mongoose = require("mongoose");
const User     = require("./models/User");
const Settings = require("./models/Settings");

mongoose.connect("mongodb://127.0.0.1:27017/shinearts")
  .then(async () => {
    console.log("Connected…");

    await User.deleteOne({ email: "admin@shinearts.com" });

    await User.create({
      name:     "Admin",
      email:    "admin@shinearts.com",
      password: "ShineArts@2025",   // plain — pre-save hook hashes it
      role:     "admin",
      isActive: true,
    });
    console.log("✅ Admin created: admin@shinearts.com / ShineArts@2025");

    await Settings.findOneAndUpdate(
      { key: "low_wall_rate" },
      { value: 13, label: "Low Wall Rate (₹/sqft)" },
      { upsert: true }
    );
    await Settings.findOneAndUpdate(
      { key: "high_wall_rate" },
      { value: 16, label: "High Wall Rate (₹/sqft)" },
      { upsert: true }
    );
    console.log("✅ Default rates set (Low: ₹13, High: ₹16)");

    mongoose.disconnect();
    console.log("Done.");
  })
  .catch(console.error);
