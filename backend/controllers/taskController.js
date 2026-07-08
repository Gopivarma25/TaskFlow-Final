const Task = require("../models/Task");
const User = require("../models/User");
const Counter = require("../models/Counter");
const { saveBase64Attachment, deleteAttachmentFile } = require("../utils/attachments");

const VALID_STATUSES = ["new", "in-progress", "hold", "completed"];
const VALID_SEVERITIES = ["low", "medium", "high", "critical"];

// Users are now looked up by email (not name/id) wherever a task is
// filtered by or assigned to a team member.
const findUserByEmail = (email) =>
  User.findOne({ email: String(email).toLowerCase().trim() });

// Atomically bumps the shared "taskId" counter and formats it as "TK01",
// "TK02", ... "TK100", etc. findOneAndUpdate + $inc is a single atomic
// operation in MongoDB, so two tasks created at the same instant can
// never end up with the same id.
const getNextTaskId = async () => {
  const counter = await Counter.findOneAndUpdate(
    { _id: "taskId" },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `TK${String(counter.seq).padStart(2, "0")}`;
};

// @route POST /api/tasks
// Admin: can assign to any user. User: can only create for themselves.
exports.createTask = async (req, res) => {
  try {
    const { title, description, startDate, ecd, assignedTo, attachments, severity } = req.body;

    if (!title || !startDate || !ecd) {
      return res.status(400).json({ message: "Title, start date and ECD are required." });
    }

    let taskSeverity = "medium";
    if (severity !== undefined) {
      if (!VALID_SEVERITIES.includes(severity)) {
        return res.status(400).json({ message: "Invalid severity value." });
      }
      taskSeverity = severity;
    }

    let targetUserId = req.user._id;

    if (req.user.role === "admin") {
      if (!assignedTo) {
        return res.status(400).json({ message: "Please choose a user to assign this task to." });
      }
      // assignedTo is the team member's email address.
      const targetUser = await findUserByEmail(assignedTo);
      if (!targetUser) {
        return res.status(404).json({ message: "No user found with that email." });
      }
      targetUserId = targetUser._id;
    }

    if (new Date(ecd) < new Date(startDate)) {
      return res.status(400).json({ message: "ECD cannot be earlier than the start date." });
    }

    let savedAttachments = [];
    if (Array.isArray(attachments) && attachments.length > 0) {
      try {
        savedAttachments = attachments.map((file) => saveBase64Attachment(file, req.user));
      } catch (attachErr) {
        return res.status(400).json({ message: attachErr.message });
      }
    }

    const taskId = await getNextTaskId();

    const task = await Task.create({
      taskId,
      title,
      description: description || "",
      startDate,
      ecd,
      severity: taskSeverity,
      assignedTo: targetUserId,
      assignedBy: req.user._id,
      createdByRole: req.user.role,
      status: "new",
      attachments: savedAttachments,
    });

    const populated = await task.populate([
      { path: "assignedTo", select: "name email" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.status(201).json({ task: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to create task.", error: err.message });
  }
};

// @route GET /api/tasks
// Admin: sees all tasks (optionally filter by ?assignedTo=). User: sees only their own tasks.
exports.listTasks = async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === "admin") {
      // ?assignedTo=<email> — filter by team member's email address.
      if (req.query.assignedTo) {
        const targetUser = await findUserByEmail(req.query.assignedTo);
        // No match: force an empty result set rather than erroring out.
        filter.assignedTo = targetUser ? targetUser._id : null;
      }
    } else {
      filter.assignedTo = req.user._id;
    }

    if (req.query.status && VALID_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const tasks = await Task.find(filter)
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({ tasks });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch tasks.", error: err.message });
  }
};

// @route GET /api/tasks/:id
exports.getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate("assignedTo", "name email")
      .populate("assignedBy", "name email");

    if (!task) return res.status(404).json({ message: "Task not found." });

    if (req.user.role !== "admin" && String(task.assignedTo._id) !== String(req.user._id)) {
      return res.status(403).json({ message: "You do not have access to this task." });
    }

    res.json({ task });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch task.", error: err.message });
  }
};

// @route PUT /api/tasks/:id
// Admin can edit any task's core fields + reassign. User can edit their own task's
// core fields (only if they created it) and update status on tasks assigned to them.
exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const isOwner = String(task.assignedTo) === String(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: "You do not have access to this task." });
    }

    const { title, description, startDate, ecd, assignedTo, status, holdReason, severity } = req.body;

    // Editing core details: admin always, or user editing their own self-created task
    const canEditCore = isAdmin || (isOwner && task.createdByRole === "user");
    if (canEditCore) {
      if (title !== undefined) task.title = title;
      if (description !== undefined) task.description = description;
      if (startDate !== undefined) task.startDate = startDate;
      if (ecd !== undefined) task.ecd = ecd;
      if (isAdmin && assignedTo) {
        // assignedTo is the team member's email address.
        const targetUser = await findUserByEmail(assignedTo);
        if (!targetUser) return res.status(404).json({ message: "No user found with that email." });
        task.assignedTo = targetUser._id;
      }
    }

    // Severity can be chosen by whoever creates the task, but once it
    // exists only an admin may change it - regardless of who owns/created it.
    if (severity !== undefined) {
      if (!isAdmin) {
        return res.status(403).json({ message: "Only an admin can change the severity." });
      }
      if (!VALID_SEVERITIES.includes(severity)) {
        return res.status(400).json({ message: "Invalid severity value." });
      }
      task.severity = severity;
    }

    // Status updates: admin or the assigned user can update status
    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ message: "Invalid status value." });
      }
      task.status = status;
      if (status === "hold") {
        if (!holdReason || !holdReason.trim()) {
          return res.status(400).json({ message: "Hold reason is required when status is 'hold'." });
        }
        task.holdReason = holdReason.trim();
      } else {
        task.holdReason = "";
      }
    } else if (holdReason !== undefined && task.status === "hold") {
      task.holdReason = holdReason.trim();
    }

    if (task.ecd < task.startDate) {
      return res.status(400).json({ message: "ECD cannot be earlier than the start date." });
    }

    await task.save();
    const populated = await task.populate([
      { path: "assignedTo", select: "name email" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.json({ task: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to update task.", error: err.message });
  }
};

// @route POST /api/tasks/:id/comments
exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: "Comment text is required." });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const isOwner = String(task.assignedTo) === String(req.user._id);
    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({ message: "You do not have access to this task." });
    }

    task.comments.push({
      author: req.user._id,
      authorName: req.user.name,
      text: text.trim(),
    });

    await task.save();
    const populated = await task.populate([
      { path: "assignedTo", select: "name email" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.status(201).json({ task: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to add comment.", error: err.message });
  }
};

// @route POST /api/tasks/:id/attachments
// Body: { attachments: [{ name, type, dataBase64 }, ...] }
// Admin or the assigned user can attach files to a task.
exports.addAttachments = async (req, res) => {
  try {
    const { attachments } = req.body;
    if (!Array.isArray(attachments) || attachments.length === 0) {
      return res.status(400).json({ message: "No files were provided." });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const isOwner = String(task.assignedTo) === String(req.user._id);
    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({ message: "You do not have access to this task." });
    }

    let saved;
    try {
      saved = attachments.map((file) => saveBase64Attachment(file, req.user));
    } catch (attachErr) {
      return res.status(400).json({ message: attachErr.message });
    }

    task.attachments.push(...saved);
    await task.save();

    const populated = await task.populate([
      { path: "assignedTo", select: "name email" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.status(201).json({ task: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to upload attachment.", error: err.message });
  }
};

// @route DELETE /api/tasks/:id/attachments/:attachmentId
// Admin or the assigned user can remove an attachment.
exports.deleteAttachment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const isOwner = String(task.assignedTo) === String(req.user._id);
    if (req.user.role !== "admin" && !isOwner) {
      return res.status(403).json({ message: "You do not have access to this task." });
    }

    const attachment = task.attachments.id(req.params.attachmentId);
    if (!attachment) return res.status(404).json({ message: "Attachment not found." });

    deleteAttachmentFile(attachment.fileName);
    attachment.deleteOne();
    await task.save();

    const populated = await task.populate([
      { path: "assignedTo", select: "name email" },
      { path: "assignedBy", select: "name email" },
    ]);

    res.json({ task: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete attachment.", error: err.message });
  }
};

// @route DELETE /api/tasks/:id
// Admin can delete any task. User can delete only tasks they created for themselves.
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });

    const isOwnSelfCreated =
      String(task.assignedTo) === String(req.user._id) && task.createdByRole === "user";

    if (req.user.role !== "admin" && !isOwnSelfCreated) {
      return res.status(403).json({ message: "You do not have permission to delete this task." });
    }

    await task.deleteOne();
    res.json({ message: "Task deleted." });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete task.", error: err.message });
  }
};
