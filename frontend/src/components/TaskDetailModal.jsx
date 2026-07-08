import React, { useRef, useState } from "react";
import Modal from "./Modal.jsx";
import StatusPill, { STATUS_META } from "./StatusPill.jsx";
import SeverityPill, { SEVERITY_META, SEVERITY_OPTIONS } from "./SeverityPill.jsx";
import api, { FILE_BASE_URL } from "../api/axios";
import { FaTrash, FaPaperclip, FaDownload } from "react-icons/fa";
import { fileToAttachmentPayload, formatFileSize, MAX_ATTACHMENT_BYTES } from "../utils/attachments.js";
import AssigneeLabel from "./AssigneeLabel.jsx";

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const formatDateTime = (d) =>
  new Date(d).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

const toInputDate = (d) => new Date(d).toISOString().split("T")[0];

const STATUS_OPTIONS = ["new", "in-progress", "hold", "completed"];

const TaskDetailModal = ({ task, currentUser, onClose, onUpdated, onDeleted }) => {
  const [status, setStatus] = useState(task.status);
  const [holdReason, setHoldReason] = useState(task.holdReason || "");
  const [showHoldInput, setShowHoldInput] = useState(task.status === "hold");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isAdmin = currentUser.role === "admin";

  // ECD editing is admin-only.
  const [editingEcd, setEditingEcd] = useState(false);
  const [ecdValue, setEcdValue] = useState(toInputDate(task.ecd));
  const [savingEcd, setSavingEcd] = useState(false);

  // Severity can be set at creation by anyone, but once the task exists
  // only an admin may change it.
  const [editingSeverity, setEditingSeverity] = useState(false);
  const [severityValue, setSeverityValue] = useState(task.severity || "medium");
  const [savingSeverity, setSavingSeverity] = useState(false);

  // Attachments
  const [uploading, setUploading] = useState(false);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState(null);
  const fileInputRef = useRef(null);

  const canDelete =
    currentUser.role === "admin" ||
    (String(task.assignedTo._id) === String(currentUser.id) && task.createdByRole === "user");

  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    setError("");
    setShowHoldInput(newStatus === "hold");
  };

  const saveStatus = async () => {
    setError("");
    if (status === "hold" && !holdReason.trim()) {
      setError("Please add a reason for putting this task on hold.");
      return;
    }
    setSavingStatus(true);
    try {
      const res = await api.put(`/tasks/${task._id}`, { status, holdReason });
      onUpdated(res.data.task);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update the status.");
    } finally {
      setSavingStatus(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setPostingComment(true);
    setError("");
    try {
      const res = await api.post(`/tasks/${task._id}/comments`, { text: comment });
      onUpdated(res.data.task);
      setComment("");
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't post your comment.");
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this task? This can't be undone.")) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${task._id}`);
      onDeleted(task._id);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't delete the task.");
      setDeleting(false);
    }
  };

  const saveEcd = async () => {
    setError("");
    if (!ecdValue) {
      setError("Please choose an ECD.");
      return;
    }
    if (new Date(ecdValue) < new Date(task.startDate)) {
      setError("ECD cannot be earlier than the start date.");
      return;
    }
    setSavingEcd(true);
    try {
      const res = await api.put(`/tasks/${task._id}`, { ecd: ecdValue });
      onUpdated(res.data.task);
      setEditingEcd(false);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update the ECD.");
    } finally {
      setSavingEcd(false);
    }
  };

  const saveSeverity = async () => {
    setError("");
    setSavingSeverity(true);
    try {
      const res = await api.put(`/tasks/${task._id}`, { severity: severityValue });
      onUpdated(res.data.task);
      setEditingSeverity(false);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update the severity.");
    } finally {
      setSavingSeverity(false);
    }
  };

  const handleFilesSelected = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = "";
    if (picked.length === 0) return;

    const tooBig = picked.find((f) => f.size > MAX_ATTACHMENT_BYTES);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 10MB. Please choose a smaller file.`);
      return;
    }

    setError("");
    setUploading(true);
    try {
      const attachments = await Promise.all(picked.map(fileToAttachmentPayload));
      const res = await api.post(`/tasks/${task._id}/attachments`, { attachments });
      onUpdated(res.data.task);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Couldn't upload the file.");
    } finally {
      setUploading(false);
    }
  };

  const deleteAttachment = async (attachmentId) => {
    setError("");
    setDeletingAttachmentId(attachmentId);
    try {
      const res = await api.delete(`/tasks/${task._id}/attachments/${attachmentId}`);
      onUpdated(res.data.task);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't delete the attachment.");
    } finally {
      setDeletingAttachmentId(null);
    }
  };

  const canManageAttachments =
    isAdmin || String(task.assignedTo._id) === String(currentUser.id);

  const statusDirty = status !== task.status || (status === "hold" && holdReason !== task.holdReason);

  return (
    <Modal onClose={onClose} wide>
      <div className="modal-header">
        <p className="modal-eyebrow">
          {task.taskId ? `${task.taskId} · ` : ""}
          <AssigneeLabel user={task.assignedTo} />
        </p>
        <button onClick={onClose} className="modal-close">×</button>
      </div>

      <div className="detail-top">
        <h2 className="detail-title">{task.title}</h2>
        <div className="detail-top-badges">
          {editingSeverity ? (
            <span className="severity-edit-row">
              <select
                value={severityValue}
                onChange={(e) => setSeverityValue(e.target.value)}
                className="form-select severity-edit-select"
              >
                {SEVERITY_OPTIONS.map((s) => (
                  <option key={s} value={s}>{SEVERITY_META[s].label}</option>
                ))}
              </select>
              <button onClick={saveSeverity} disabled={savingSeverity} className="ecd-save-btn">
                {savingSeverity ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingSeverity(false);
                  setSeverityValue(task.severity || "medium");
                }}
                className="ecd-cancel-btn"
              >
                Cancel
              </button>
            </span>
          ) : (
            <span className="severity-display">
              <SeverityPill severity={task.severity} />
              {isAdmin && (
                <button type="button" onClick={() => setEditingSeverity(true)} className="ecd-edit-link">
                  Edit
                </button>
              )}
            </span>
          )}
          <StatusPill status={task.status} />
        </div>
      </div>

      {task.description && <p className="detail-desc">{task.description}</p>}

      <div className="detail-meta">
        <span>Start {formatDate(task.startDate)}</span>

        {editingEcd ? (
          <span className="ecd-edit-row">
            ECD
            <input
              type="date"
              value={ecdValue}
              onChange={(e) => setEcdValue(e.target.value)}
              className="form-input ecd-edit-input"
            />
            <button onClick={saveEcd} disabled={savingEcd} className="ecd-save-btn">
              {savingEcd ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingEcd(false);
                setEcdValue(toInputDate(task.ecd));
              }}
              className="ecd-cancel-btn"
            >
              Cancel
            </button>
          </span>
        ) : (
          <span>
            ECD {formatDate(task.ecd)}
            {isAdmin && (
              <button type="button" onClick={() => setEditingEcd(true)} className="ecd-edit-link">
                Edit
              </button>
            )}
          </span>
        )}

        <span>Assigned by <AssigneeLabel user={task.assignedBy} /></span>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="status-box">
        <p className="status-box-label">Update status</p>
        <div className="status-options">
          {STATUS_OPTIONS.map((opt) => {
            const meta = STATUS_META[opt];
            const active = status === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleStatusChange(opt)}
                className={`status-option-btn ${meta.className} ${active ? "selected" : ""}`}
              >
                {meta.label}
              </button>
            );
          })}
        </div>

        {showHoldInput && (
          <div className="form-group">
            <label className="form-label">Why is this on hold?</label>
            <textarea
              rows={2}
              value={holdReason}
              onChange={(e) => setHoldReason(e.target.value)}
              placeholder="e.g. Waiting on design review from the brand team"
              className="form-textarea"
            />
          </div>
        )}

        {statusDirty && (
          <button onClick={saveStatus} disabled={savingStatus} className="btn btn-primary btn-block">
            {savingStatus ? "Saving…" : "Save status"}
          </button>
        )}
      </div>

      <div className="attachments-section">
        <div className="attachments-section-header">
          <p className="comments-section-label attachments-label">
            Attachments {task.attachments?.length ? `(${task.attachments.length})` : ""}
          </p>
          {canManageAttachments && (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="btn btn-secondary btn-small"
              >
                {uploading ? "Uploading…" : "+ Add file"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFilesSelected}
                style={{ display: "none" }}
              />
            </>
          )}
        </div>

        {(!task.attachments || task.attachments.length === 0) ? (
          <p className="no-comments">No attachments yet.</p>
        ) : (
          <ul className="attachment-list">
            {task.attachments.map((a) => {
              const isImage = a.mimeType?.startsWith("image/");
              return (
              <li key={a._id} className="attachment-list-item">
                <a
                  href={`${FILE_BASE_URL}${a.url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="attachment-link"
                >
                  {isImage ? (
                    <img
                      src={`${FILE_BASE_URL}${a.url}`}
                      alt={a.originalName}
                      className="attachment-thumb"
                      loading="lazy"
                    />
                  ) : (
                    <FaPaperclip className="attachment-icon" />
                  )}
                  <span className="attachment-name">{a.originalName}</span>
                  <span className="attachment-size">{formatFileSize(a.size)}</span>
                  <FaDownload className="attachment-download-icon" />
                </a>
                {canManageAttachments && (
                  <button
                    type="button"
                    onClick={() => deleteAttachment(a._id)}
                    disabled={deletingAttachmentId === a._id}
                    className="attachment-remove-btn"
                  >
                    {deletingAttachmentId === a._id ? "Removing…" : "Remove"}
                  </button>
                )}
              </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="comments-section-label">
        Comments {task.comments?.length ? `(${task.comments.length})` : ""}
      </p>

      <div className="comment-list">
        {task.comments?.length === 0 && (
          <p className="no-comments">No comments yet — be the first to add one.</p>
        )}
        {[...(task.comments || [])]
          .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
          .map((c) => (
          <div key={c._id} className="comment-item">
            <div className="comment-item-top">
              <span className="comment-author">{c.authorName}</span>
              <span className="comment-date">{formatDateTime(c.createdAt)}</span>
            </div>
            <p className="comment-text">{c.text}</p>
          </div>
        ))}
      </div>

      <form onSubmit={submitComment} className="comment-form">
        <input
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Add a comment…"
          className="form-input"
        />
        <button type="submit" disabled={postingComment || !comment.trim()} className="btn btn-primary">
          Post
        </button>
      </form>

      {canDelete && (
        <div className="delete-row">
          <button onClick={handleDelete} disabled={deleting} className="btn-danger">
            {deleting ? "Deleting…" : <FaTrash className="trash-icon"/>}
          </button>
        </div>
      )}
    </Modal>
  );
};

export default TaskDetailModal;
