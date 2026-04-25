const User = require("../models/User");

// GET /api/users  (admin only)
async function getUsers(req, res) {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// POST /api/users  (admin only)
async function createUser(req, res) {
  const { name, email, password, role } = req.body;
  try {
    const exists = await User.findOne({ email });
    if (exists)
      return res.status(400).json({ success: false, error: "Email already registered" });

    const user = await User.create({ name, email, password, role: role || "user" });
    res.status(201).json({
      success: true,
      data: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
}

// PUT /api/users/:id  (admin only)
async function updateUser(req, res) {
  try {
    const { name, role, isActive, password } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: "User not found" });

    if (name)     user.name     = name;
    if (role)     user.role     = role;
    if (typeof isActive === "boolean") user.isActive = isActive;
    if (password) user.password = password;   // pre-save hook re-hashes

    await user.save();
    res.json({ success: true, data: { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive } });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
}

// DELETE /api/users/:id  (admin only)
async function deleteUser(req, res) {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ success: false, error: "Cannot delete yourself" });
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "User deleted" });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { getUsers, createUser, updateUser, deleteUser };
