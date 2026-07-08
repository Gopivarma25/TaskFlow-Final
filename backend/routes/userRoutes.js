const express = require("express");
const router = express.Router();
const { listUsers } = require("../controllers/userController");
const { protect, requireRole } = require("../middleware/auth");

router.get("/", protect, requireRole("admin"), listUsers);

module.exports = router;
