import { useState } from 'react';
import './TaskManagement.css';
import { Task, TaskCreate, TaskStatus, TaskPriority, TaskUpdate } from '../types';

interface TaskManagementProps {
  tasks: Task[];
  onUpdateTask: (taskId: number, updates: TaskUpdate) => Promise<void>;
  onCreateTask: (taskData: TaskCreate) => Promise<void>;
  onDeleteTask: (taskId: number) => Promise<void>;
}

type FilterStatus = 'all' | TaskStatus;
type SortBy = 'id' | 'priority' | 'progress';

const TaskManagement = ({ tasks, onUpdateTask, onCreateTask, onDeleteTask }: TaskManagementProps) => {
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [sortBy, setSortBy] = useState<SortBy>('id');

  const [newTask, setNewTask] = useState<TaskCreate>({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
    assignee: '',
    start_date: '',
    end_date: '',
    progress: 0,
    dependencies: []
  });

  const handleCreateTask = () => {
    onCreateTask(newTask);
    setNewTask({
      title: '',
      description: '',
      status: 'todo',
      priority: 'medium',
      assignee: '',
      start_date: '',
      end_date: '',
      progress: 0,
      dependencies: []
    });
    setShowCreateForm(false);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
  };

  const handleSaveEdit = () => {
    if (editingTask) {
      onUpdateTask(editingTask.id, editingTask);
      setEditingTask(null);
    }
  };

  const getPriorityColor = (priority: TaskPriority): string => {
    const colors: Record<TaskPriority, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722',
      urgent: '#f44336'
    };
    return colors[priority];
  };

  const getStatusColor = (status: TaskStatus): string => {
    const colors: Record<TaskStatus, string> = {
      todo: '#9e9e9e',
      in_progress: '#2196f3',
      review: '#ff9800',
      done: '#4caf50'
    };
    return colors[status];
  };

  const filteredTasks = tasks
    .filter(task => filterStatus === 'all' || task.status === filterStatus)
    .sort((a, b) => {
      if (sortBy === 'priority') {
        const priorityOrder: Record<TaskPriority, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      if (sortBy === 'progress') {
        return b.progress - a.progress;
      }
      return a.id - b.id;
    });

  return (
    <div className="task-management">
      <div className="task-header">
        <h2>Task Management</h2>
        <button className="btn-primary" onClick={() => setShowCreateForm(true)}>
          + Create New Task
        </button>
      </div>

      <div className="task-controls">
        <div className="filter-group">
          <label>Filter by Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}>
            <option value="all">All Tasks</option>
            <option value="todo">To Do</option>
            <option value="in_progress">In Progress</option>
            <option value="review">Review</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
            <option value="id">ID</option>
            <option value="priority">Priority</option>
            <option value="progress">Progress</option>
          </select>
        </div>
      </div>

      {showCreateForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Create New Task</h3>
            <div className="form-group">
              <label>Title:</label>
              <input
                type="text"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Description:</label>
              <textarea
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={newTask.status}
                  onChange={(e) => setNewTask({ ...newTask, status: e.target.value as TaskStatus })}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority:</label>
                <select
                  value={newTask.priority}
                  onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as TaskPriority })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Assignee:</label>
              <input
                type="text"
                value={newTask.assignee}
                onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Start Date:</label>
                <input
                  type="date"
                  value={newTask.start_date}
                  onChange={(e) => setNewTask({ ...newTask, start_date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>End Date:</label>
                <input
                  type="date"
                  value={newTask.end_date}
                  onChange={(e) => setNewTask({ ...newTask, end_date: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setShowCreateForm(false)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleCreateTask}>
                Create Task
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTask && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Edit Task</h3>
            <div className="form-group">
              <label>Title:</label>
              <input
                type="text"
                value={editingTask.title}
                onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label>Description:</label>
              <textarea
                value={editingTask.description}
                onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })}
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={editingTask.status}
                  onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value as TaskStatus })}
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="review">Review</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Priority:</label>
                <select
                  value={editingTask.priority}
                  onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value as TaskPriority })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label>Progress: {editingTask.progress}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={editingTask.progress}
                onChange={(e) => setEditingTask({ ...editingTask, progress: parseInt(e.target.value) })}
              />
            </div>
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => setEditingTask(null)}>
                Cancel
              </button>
              <button className="btn-primary" onClick={handleSaveEdit}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="tasks-table">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Title</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Assignee</th>
              <th>Progress</th>
              <th>Dates</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTasks.map(task => (
              <tr key={task.id}>
                <td>{task.id}</td>
                <td>
                  <div className="task-title">{task.title}</div>
                  <div className="task-description">{task.description}</div>
                </td>
                <td>
                  <span className="badge" style={{ backgroundColor: getStatusColor(task.status) }}>
                    {task.status.replace('_', ' ').toUpperCase()}
                  </span>
                </td>
                <td>
                  <span className="badge" style={{ backgroundColor: getPriorityColor(task.priority) }}>
                    {task.priority.toUpperCase()}
                  </span>
                </td>
                <td>{task.assignee}</td>
                <td>
                  <div className="progress-container">
                    <div className="progress-bar" style={{ width: `${task.progress}%` }}></div>
                    <span className="progress-text">{task.progress}%</span>
                  </div>
                </td>
                <td>
                  <div className="dates">
                    <div>Start: {task.start_date}</div>
                    <div>End: {task.end_date}</div>
                  </div>
                </td>
                <td>
                  <div className="action-buttons">
                    <button className="btn-edit" onClick={() => handleEditTask(task)}>
                      ✏️ Edit
                    </button>
                    <button className="btn-delete" onClick={() => onDeleteTask(task.id)}>
                      🗑️ Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="task-summary">
        <div className="summary-card">
          <h4>Total Tasks</h4>
          <div className="summary-value">{tasks.length}</div>
        </div>
        <div className="summary-card">
          <h4>To Do</h4>
          <div className="summary-value">{tasks.filter(t => t.status === 'todo').length}</div>
        </div>
        <div className="summary-card">
          <h4>In Progress</h4>
          <div className="summary-value">{tasks.filter(t => t.status === 'in_progress').length}</div>
        </div>
        <div className="summary-card">
          <h4>Completed</h4>
          <div className="summary-value">{tasks.filter(t => t.status === 'done').length}</div>
        </div>
      </div>
    </div>
  );
};

export default TaskManagement;

