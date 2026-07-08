const express = require("express");
const router = express.Router();
const {
  createTask,
  listTasks,
  getTask,
  updateTask,
  addComment,
  deleteTask,
  addAttachments,
  deleteAttachment,
} = require("../controllers/taskController");
const { protect } = require("../middleware/auth");

router.use(protect);

router.route("/").get(listTasks).post(createTask);
router.route("/:id").get(getTask).put(updateTask).delete(deleteTask);
router.post("/:id/comments", addComment);
router.post("/:id/attachments", addAttachments);
router.delete("/:id/attachments/:attachmentId", deleteAttachment);

module.exports = router;
