const mongoose = require("mongoose");

// One document per named counter (e.g. _id: "taskId"). Incrementing via
// findOneAndUpdate + $inc is atomic in MongoDB, so concurrent task creation
// can never hand out the same number twice.
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

module.exports = mongoose.model("Counter", counterSchema);
