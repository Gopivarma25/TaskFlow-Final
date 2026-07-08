import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import api from "../api/axios";
import Topbar from "../components/Topbar.jsx";
import TaskCard from "../components/TaskCard.jsx";
import KanbanBoard from "../components/KanbanBoard.jsx";
import NewTaskModal from "../components/NewTaskModal.jsx";
import TaskDetailModal from "../components/TaskDetailModal.jsx";
import UserSearchSelect from "../components/UserSearchSelect.jsx";
import { STATUS_META } from "../components/StatusPill.jsx";

const STATUS_FILTERS = ["all", "new", "in-progress", "hold", "completed"];

const Dashboard = () => {
  const { user } = useAuth();
  const isAdmin = user.role === "admin";

  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [assignedByFilter, setAssignedByFilter] = useState("all");
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const loadTasks = async () => {
    try {
      const res = await api.get("/tasks");
      setTasks(res.data.tasks);
    } catch (err) {
      setError("Couldn't load your tasks. Try refreshing the page.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
    if (isAdmin) {
      api.get("/users").then((res) => setUsers(res.data.users)).catch(() => {});
    }
  }, []);

  const counts = useMemo(() => {
    const c = { all: tasks.length, new: 0, "in-progress": 0, hold: 0, completed: 0 };
    tasks.forEach((t) => (c[t.status] = (c[t.status] || 0) + 1));
    return c;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const statusMatch = statusFilter === "all" || t.status === statusFilter;
      // Assignee filters match on email, not id/name.
      const assigneeMatch = assigneeFilter === "all" || t.assignedTo?.email === assigneeFilter;
      const assignedByMatch = assignedByFilter === "all" || t.assignedBy?.email === assignedByFilter;
      return statusMatch && assigneeMatch && assignedByMatch;
    });
  }, [tasks, statusFilter, assigneeFilter, assignedByFilter]);

  // Same as filteredTasks but ignores the status filter, since the Kanban
  // board itself groups tasks by status across all four columns.
  const kanbanTasks = useMemo(() => {
    return tasks.filter(
      (t) =>
        (assigneeFilter === "all" || t.assignedTo?.email === assigneeFilter) &&
        (assignedByFilter === "all" || t.assignedBy?.email === assignedByFilter)
    );
  }, [tasks, assigneeFilter, assignedByFilter]);

  const handleCreated = (task) => setTasks((prev) => [task, ...prev]);
  const handleUpdated = (task) => {
    setTasks((prev) => prev.map((t) => (t._id === task._id ? task : t)));
    setSelectedTask((prev) => (prev && prev._id === task._id ? task : prev));
  };
  const handleDeleted = (id) => setTasks((prev) => prev.filter((t) => t._id !== id));

  const handleStatusChange = async (task, newStatus) => {
    let holdReason = task.holdReason || "";
    if (newStatus === "hold" && !holdReason.trim()) {
      const entered = window.prompt("Why is this task on hold?");
      if (entered === null) return; // cancelled the move
      if (!entered.trim()) {
        setError("A hold reason is required to move a task to On hold.");
        return;
      }
      holdReason = entered.trim();
    }
    try {
      const res = await api.put(`/tasks/${task._id}`, { status: newStatus, holdReason });
      handleUpdated(res.data.task);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn't update the task's status.");
    }
  };

  return (
    <div>
      <Topbar onNewTask={() => setShowNewModal(true)} />

      <div className="container">
        <h1 className="page-title">
          {isAdmin ? "All tasks" : `Welcome back, ${user.name.split(" ")[0]}`}
        </h1>

        <div className="stats-row">
          {STATUS_FILTERS.map((s) => {
            const meta = s === "all" ? null : STATUS_META[s];
            const active = statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`stat-card ${active ? "active" : ""}`}
              >
                <p className="stat-count">{counts[s] || 0}</p>
                <p className="stat-label">{s === "all" ? "All tasks" : meta.label}</p>
              </button>
            );
          })}
        </div>

        {isAdmin && users.length > 0 && (
          <div className="filter-bar">
            <div className="filter-field">
              <label className="filter-label">Assigned to</label>
              <UserSearchSelect
                users={users}
                value={assigneeFilter}
                onChange={setAssigneeFilter}
                placeholder="Search team member…"
                allowAll
                allOptionLabel="Everyone"
              />
            </div>
            <div className="filter-field">
              <label className="filter-label">Assigned by</label>
              <UserSearchSelect
                users={users}
                value={assignedByFilter}
                onChange={setAssignedByFilter}
                placeholder="Search team member…"
                allowAll
                allOptionLabel="Everyone"
              />
            </div>
          </div>
        )}

        {error && <div className="error-box">{error}</div>}

        {loading ? (
          <p className="loading-text">Loading tasks…</p>
        ) : tasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No tasks here yet</p>
            <p className="empty-state-desc">Create your first task to get started.</p>
            <button onClick={() => setShowNewModal(true)} className="btn btn-primary">
              + New task
            </button>
          </div>
        ) : statusFilter === "all" ? (
          <KanbanBoard
            tasks={kanbanTasks}
            showAssignee={isAdmin}
            onOpen={(task) => setSelectedTask(task)}
            onStatusChange={handleStatusChange}
          />
        ) : filteredTasks.length === 0 ? (
          <div className="empty-state">
            <p className="empty-state-title">No tasks here yet</p>
            <p className="empty-state-desc">Nothing matches this filter right now.</p>
            <button onClick={() => setShowNewModal(true)} className="btn btn-primary">
              + New task
            </button>
          </div>
        ) : (
          <div className="task-grid">
            {filteredTasks.map((task) => (
              <TaskCard
                key={task._id}
                task={task}
                showAssignee={isAdmin}
                onOpen={() => setSelectedTask(task)}
              />
            ))}
          </div>
        )}
      </div>

      {showNewModal && (
        <NewTaskModal
          user={user}
          users={users}
          onClose={() => setShowNewModal(false)}
          onCreated={handleCreated}
        />
      )}

      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          currentUser={user}
          onClose={() => setSelectedTask(null)}
          onUpdated={handleUpdated}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
};

export default Dashboard;
