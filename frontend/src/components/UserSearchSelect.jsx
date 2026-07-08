import React, { useEffect, useRef, useState } from "react";

const displayLabel = (u) => `${u.name} (${u.email})`;

// A searchable combobox for picking a user by name — shows "Name (email)"
// in the results list. Used anywhere we previously had a plain <select>
// of team members (assign-to field, assignee filters, etc).
const UserSearchSelect = ({
  users,
  value, // selected user's email, or "all" when allowAll is used
  onChange,
  placeholder = "Search by name or email…",
  allowAll = false,
  allOptionLabel = "Everyone",
  required = false,
  disabled = false,
}) => {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const selectedUser = users.find((u) => u.email === value);

  // Keep the input text in sync with the current selection whenever the
  // dropdown is closed (but let the user's own typing win while it's open).
  useEffect(() => {
    if (open) return;
    if (allowAll && value === "all") setQuery(allOptionLabel);
    else if (selectedUser) setQuery(displayLabel(selectedUser));
    else setQuery("");
  }, [open, value, selectedUser, allowAll, allOptionLabel]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const q = query.trim().toLowerCase();
  const filtered = users.filter((u) => {
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });
  const showAllOption = allowAll && (!q || allOptionLabel.toLowerCase().includes(q));

  const handleSelect = (u) => {
    onChange(u.email);
    setQuery(displayLabel(u));
    setOpen(false);
  };

  const handleSelectAll = () => {
    onChange("all");
    setQuery(allOptionLabel);
    setOpen(false);
  };

  return (
    <div className="user-search-select" ref={containerRef}>
      <input
        type="text"
        className="form-input"
        placeholder={placeholder}
        value={query}
        onFocus={() => {
          setOpen(true);
          setQuery("");
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        required={required && !allowAll}
        disabled={disabled}
        autoComplete="off"
      />
      {open && (
        <div className="user-search-dropdown" onMouseDown={(e) => e.preventDefault()}>
          {showAllOption && (
            <button
              type="button"
              className={`user-search-option user-search-option-all ${value === "all" ? "selected" : ""}`}
              onClick={handleSelectAll}
            >
              {allOptionLabel}
            </button>
          )}
          {filtered.length === 0 ? (
            <p className="user-search-empty">No matches</p>
          ) : (
            filtered.map((u) => (
              <button
                type="button"
                key={u._id}
                className={`user-search-option ${u.email === value ? "selected" : ""}`}
                onClick={() => handleSelect(u)}
              >
                <span className="user-search-name">{u.name}</span>
                <span className="user-search-email">{u.email}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default UserSearchSelect;
