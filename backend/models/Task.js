const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorName: { type: String, required: true },
    text: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    fileName: { type: String, required: true }, // name on disk
    mimeType: { type: String, default: "application/octet-stream" },
    size: { type: Number, default: 0 },
    url: { type: String, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    uploadedByEmail: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    // Human-readable, sequential ticket id (e.g. "TK01", "TK02", ...).
    // Generated once at creation time and never changes.
    taskId: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    status: {
      type: String,
      enum: ["new", "in-progress", "hold", "completed"],
      default: "new",
    },
    holdReason: {
      type: String,
      default: "",
      trim: true,
      validate: {
        validator: function (value) {
          // holdReason required whenever status is 'hold'
          if (this.status === "hold") {
            return !!value && value.trim().length > 0;
          }
          return true;
        },
        message: "Hold reason is required when status is 'hold'.",
      },
    },
    startDate: { type: Date, required: true },
    ecd: { type: Date, required: true }, // Estimated Completion Date
    // Set by whoever creates the task. After creation, only an admin may
    // change it (enforced in taskController.updateTask).
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdByRole: { type: String, enum: ["admin", "user"], required: true },
    comments: [commentSchema],
    attachments: [attachmentSchema],
  },
  { timestamps: true }
);

taskSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model("Task", taskSchema);
