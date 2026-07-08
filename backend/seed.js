// Run with: npm run seed
require("dotenv").config();
const connectDB = require("./config/db");
const User = require("./models/User");
const mongoose = require("mongoose");

const run = async () => {
  await connectDB();

  const admin = await User.findOne({ email: "admin@taskflow.dev" });
  if (!admin) {
    await User.create({
      name: "Ada Admin",
      email: "admin@taskflow.dev",
      password: "admin123",
      role: "admin",
    });
    console.log("Created admin -> admin@taskflow.dev / admin123");
  } else {
    console.log("Admin already exists.");
  }

  const user = await User.findOne({ email: "user@taskflow.dev" });
  if (!user) {
    await User.create({
      name: "Uma User",
      email: "user@taskflow.dev",
      password: "user1234",
      role: "user",
    });
    console.log("Created user -> user@taskflow.dev / user1234");
  } else {
    console.log("Demo user already exists.");
  }

  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
