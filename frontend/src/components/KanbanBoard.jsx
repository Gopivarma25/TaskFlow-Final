import React, { useState } from "react";
import TaskCard from "./TaskCard.jsx";
import { STATUS_META } from "./StatusPill.jsx";

const COLUMNS = ["new", "in-progress", "hold", "completed"];

const KanbanBoard = ({ tasks, showAssignee, onOpen, onStatusChange }) => {
  const [draggingId, setDraggingId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const handleDragStart = (e, task) => {
    setDraggingId(task._id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", task._id);
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverCol(null);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    setDragOverCol(null);
    const task = tasks.find((t) => t._id === draggingId);
    setDraggingId(null);
    if (!task || task.status === status) return;
    onStatusChange(task, status);
  };

  return (
    <div className="kanban-board">
      {COLUMNS.map((col) => {
        const meta = STATUS_META[col];
        const colTasks = tasks.filter((t) => t.status === col);
        return (
          <div
            key={col}
            className={`kanban-column ${dragOverCol === col ? "kanban-column-over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (dragOverCol !== col) setDragOverCol(col);
            }}
            onDragLeave={() => setDragOverCol((c) => (c === col ? null : c))}
            onDrop={(e) => handleDrop(e, col)}
          >
            <div className={`kanban-column-header status-${col}`}>
              <span>{meta.label}</span>
              <span className="kanban-column-count">{colTasks.length}</span>
            </div>

            <div className="kanban-column-body">
              {colTasks.length === 0 ? (
                <p className="kanban-empty">Drop a task here</p>
              ) : (
                colTasks.map((task) => (
                  <TaskCard
                    key={task._id}
                    task={task}
                    showAssignee={showAssignee}
                    onOpen={() => onOpen(task)}
                    draggable
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;
