import React from "react";

export const SEVERITY_META = {
  low: { label: "Low", className: "severity-low" },
  medium: { label: "Medium", className: "severity-medium" },
  high: { label: "High", className: "severity-high" },
  critical: { label: "Critical", className: "severity-critical" },
};

export const SEVERITY_OPTIONS = ["low", "medium", "high", "critical"];

const SeverityPill = ({ severity }) => {
  const meta = SEVERITY_META[severity] || SEVERITY_META.medium;
  return <span className={`severity-badge ${meta.className}`}>{meta.label}</span>;
};

export default SeverityPill;
