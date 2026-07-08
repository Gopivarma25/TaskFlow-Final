const User = require("../models/User");

// @route GET /api/users
// Accessible to admin only - used to populate the "assign to" dropdown
exports.listUsers = async (req, res) => {
  try {
    const users = await User.find({}).select("name email role createdAt").sort({ name: 1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch users.", error: err.message });
  }
};
