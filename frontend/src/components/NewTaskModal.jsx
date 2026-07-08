import React, { useState } from "react";
import Modal from "./Modal.jsx";
import api from "../api/axios";
import { fileToAttachmentPayload, formatFileSize, MAX_ATTACHMENT_BYTES } from "../utils/attachments.js";
import { SEVERITY_OPTIONS, SEVERITY_META } from "./SeverityPill.jsx";
import UserSearchSelect from "./UserSearchSelect.jsx";

const todayISO = () => new Date().toISOString().split("T")[0];

const NewTaskModal = ({ user, users, onClose, onCreated }) => {
  const isAdmin = user.role === "admin";
  const [form, setForm] = useState({
    title: "",
    description: "",
    startDate: todayISO(),
    ecd: "",
    severity: "medium",
    // Team members are now selected/matched by email, not name or id.
    assignedTo: isAdmin ? "" : user.email,
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    const tooBig = picked.find((f) => f.size > MAX_ATTACHMENT_BYTES);
    if (tooBig) {
      setError(`"${tooBig.name}" is larger than 10MB. Please choose a smaller file.`);
      e.target.value = "";
      return;
    }
    setError("");
    setFiles((prev) => [...prev, ...picked]);
  };

  const removeFile = (idx) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (isAdmin && !form.assignedTo) {
      setError("Please choose who this task is assigned to.");
      return;
    }
    setSubmitting(true);
    try {
      const attachments = await Promise.all(files.map(fileToAttachmentPayload));
      const res = await api.post("/tasks", { ...form, attachments });
      onCreated(res.data.task);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Couldn't create the task. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal onClose={onClose}>
      <div className="modal-header">
        <p className="modal-eyebrow">New task</p>
        <button onClick={onClose} className="modal-close">×</button>
      </div>
      <h2 className="modal-title">{isAdmin ? "Assign a task" : "Create a task for yourself"}</h2>

      {error && <div className="error-box">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Task name</label>
          <input
            name="title"
            required
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Draft Q3 onboarding email"
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label className="form-label">Description</label>
          <textarea
            name="description"
            rows={3}
            value={form.description}
            onChange={handleChange}
            placeholder="What needs to get done?"
            className="form-textarea"
          />
        </div>

        {isAdmin && (
          <div className="form-group">
            <label className="form-label">Assign to</label>
            <UserSearchSelect
              users={users}
              value={form.assignedTo}
              onChange={(email) => setForm((prev) => ({ ...prev, assignedTo: email }))}
              placeholder="Search team member by name or email…"
              required
            />
          </div>
        )}

        <div className="form-group">
          <label className="form-label">Severity</label>
          <select
            name="severity"
            value={form.severity}
            onChange={handleChange}
            className="form-select"
          >
            {SEVERITY_OPTIONS.map((s) => (
              <option key={s} value={s}>{SEVERITY_META[s].label}</option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Start date</label>
            <input
              type="date"
              name="startDate"
              required
              value={form.startDate}
              onChange={handleChange}
              className="form-input"
            />
          </div>
          <div className="form-group">
            <label className="form-label">ECD</label>
            <input
              type="date"
              name="ecd"
              required
              value={form.ecd}
              onChange={handleChange}
              className="form-input"
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Attachments</label>
          <input type="file" multiple onChange={handleFileChange} className="form-input" />
          {files.length > 0 && (
            <ul className="attachment-pick-list">
              {files.map((f, idx) => (
                <li key={`${f.name}-${idx}`} className="attachment-pick-item">
                  <span>{f.name} <span className="attachment-size">({formatFileSize(f.size)})</span></span>
                  <button type="button" onClick={() => removeFile(idx)} className="attachment-remove-btn">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="form-actions">
          <button type="button" onClick={onClose} className="btn btn-secondary">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? "Creating…" : "Create task"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default NewTaskModal;
