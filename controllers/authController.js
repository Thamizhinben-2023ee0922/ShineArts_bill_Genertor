const jwt  = require("jsonwebtoken");
const User = require("../models/User");
const { JWT_SECRET } = require("../middleware/auth");

function signToken(id) {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: "30d" });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ success: false, error: "Email and password required" });

  try {
    const user = await User.findOne({ email });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success: false, error: "Invalid credentials" });

    if (!user.isActive)
      return res.status(403).json({ success: false, error: "Account disabled" });

    res.json({
      success: true,
      token: signToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getMe(req, res) {
  res.json({ success: true, user: req.user });
}

module.exports = { login, getMe };
