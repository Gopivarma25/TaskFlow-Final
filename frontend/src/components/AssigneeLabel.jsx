import React from "react";

// Renders a user as "Name (email)" — name at normal weight/size,
// email small and light. Falls back gracefully if the user isn't populated.
const AssigneeLabel = ({ user, className = "" }) => {
  if (!user) return null;
  return (
    <span className={`assignee-label ${className}`}>
      <span className="assignee-name">{user.name}</span>{" "}
      {user.email && <span className="assignee-email">({user.email})</span>}
    </span>
  );
};

export default AssigneeLabel;
