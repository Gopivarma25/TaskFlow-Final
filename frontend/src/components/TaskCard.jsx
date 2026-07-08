import React from "react";
import StatusPill from "./StatusPill.jsx";
import SeverityPill from "./SeverityPill.jsx";
import AssigneeLabel from "./AssigneeLabel.jsx";
import { FaPaperclip } from "react-icons/fa";

const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

const isOverdue = (task) =>
  task.status !== "completed" && new Date(task.ecd) < new Date(new Date().toDateString());

const TaskCard = ({ task, showAssignee, onOpen, draggable, onDragStart, onDragEnd }) => {
  const overdue = isOverdue(task);

  return (
    <button
      onClick={onOpen}
      className="task-card"
      draggable={draggable}
      onDragStart={draggable ? (e) => onDragStart(e, task) : undefined}
      onDragEnd={draggable ? onDragEnd : undefined}
    >
      <div className="task-card-top">
        <div className="task-title-group">
          {task.taskId && <span className="task-id-tag">{task.taskId}</span>}
          <h3 className="task-title">{task.title}</h3>
        </div>
        <div className="task-card-badges">
          <SeverityPill severity={task.severity} />
          <StatusPill status={task.status} />
        </div>
      </div>

      {task.description && <p className="task-desc">{task.description}</p>}

      {task.status === "hold" && task.holdReason && (
        <div className="hold-box">
          <p className="hold-box-label">Hold reason</p>
          <p className="hold-box-text">{task.holdReason}</p>
        </div>
      )}

      {showAssignee && task.assignedTo && (
        <p className="assignee-line">
          Assigned to <AssigneeLabel user={task.assignedTo} />
        </p>
      )}

      <div className="task-meta">
        <span>Start {formatDate(task.startDate)}</span>
        <span className={overdue ? "overdue-text" : ""}>
          ECD {formatDate(task.ecd)}{overdue && " · overdue"}
        </span>
      </div>

      {(task.comments?.length > 0 || task.attachments?.length > 0) && (
        <div className="card-footer-meta">
          {task.comments?.length > 0 && (
            <span className="comment-count">
              {task.comments.length} comment{task.comments.length > 1 ? "s" : ""}
            </span>
          )}
          {task.attachments?.length > 0 && (
            <span className="attachment-count">
              <FaPaperclip className="attachment-icon" /> {task.attachments.length}
            </span>
          )}
        </div>
      )}
    </button>
  );
};

export default TaskCard;
