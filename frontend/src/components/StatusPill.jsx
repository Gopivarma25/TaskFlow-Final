import React from "react";

export const STATUS_META = {
  new: { label: "New", className: "status-new" },
  "in-progress": { label: "In progress", className: "status-in-progress" },
  hold: { label: "On hold", className: "status-hold" },
  completed: { label: "Completed", className: "status-completed" },
};

const StatusPill = ({ status }) => {
  const meta = STATUS_META[status] || STATUS_META.new;
  return <span className={`status-badge ${meta.className}`}>{meta.label}</span>;
};

export default StatusPill;
