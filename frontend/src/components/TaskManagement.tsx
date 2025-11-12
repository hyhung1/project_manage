import { useState, useMemo } from 'react';
import './TaskManagement.css';
import { Task, TaskCreate, TaskStatus, TaskComplexity, TaskUpdate, Project } from '../types';

interface TaskManagementProps {
  tasks: Task[];
  projects: Project[];
  onUpdateTask: (taskId: number, updates: TaskUpdate) => Promise<void>;
  onCreateTask: (taskData: TaskCreate) => Promise<void>;
  onDeleteTask: (taskId: number) => Promise<void>;
}

type FilterStatus = 'all' | TaskStatus;
type SortBy = 'id' | 'complexity' | 'progress' | 'project';
type ViewMode = 'flat' | 'grouped';

const TaskManagement = ({ tasks, projects, onUpdateTask, onCreateTask, onDeleteTask }: TaskManagementProps) => {
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterProject, setFilterProject] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortBy>('id');
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');

  const [newTask, setNewTask] = useState<TaskCreate>({
    title: '',
    description: '',
    status: 'in_progress',
    complexity: 'medium',
    assignee: '',
    start_date: '',
    end_date: '',
    progress: 0,
    dependencies: [],
    project_id: undefined,
    project_name: undefined
  });

  const handleCreateTask = () => {
    // If project_id is set, find and set project_name
    if (newTask.project_id) {
      const project = projects.find(p => p.id === newTask.project_id);
      if (project) {
        newTask.project_name = project.name;
      }
    }
    onCreateTask(newTask);
    setNewTask({
      title: '',
      description: '',
      status: 'in_progress',
      complexity: 'medium',
      assignee: '',
      start_date: '',
      end_date: '',
      progress: 0,
      dependencies: [],
      project_id: undefined,
      project_name: undefined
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

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
  };

  const getStatusColor = (status: TaskStatus): string => {
    const colors: Record<TaskStatus, string> = {
      in_progress: '#2196f3',
      done: '#4caf50'
    };
    return colors[status];
  };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(task => filterStatus === 'all' || task.status === filterStatus)
      .filter(task => filterProject === 'all' || task.project_id === filterProject)
      .sort((a, b) => {
        if (sortBy === 'project') {
          const projectA = a.project_name || '';
          const projectB = b.project_name || '';
          return projectA.localeCompare(projectB);
        }
        if (sortBy === 'complexity') {
          const complexityOrder: Record<TaskComplexity, number> = { high: 0, medium: 1, low: 2 };
          return complexityOrder[a.complexity] - complexityOrder[b.complexity];
        }
        if (sortBy === 'progress') {
          return b.progress - a.progress;
        }
        return a.id - b.id;
      });
  }, [tasks, filterStatus, filterProject, sortBy]);

  // Group tasks by project
  const groupedTasks = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    filteredTasks.forEach(task => {
      const projectKey = task.project_name || 'Unassigned';
      if (!groups[projectKey]) {
        groups[projectKey] = [];
      }
      groups[projectKey].push(task);
    });
    return groups;
  }, [filteredTasks]);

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
          <label>View:</label>
          <select value={viewMode} onChange={(e) => setViewMode(e.target.value as ViewMode)}>
            <option value="grouped">Grouped by Project</option>
            <option value="flat">Flat List</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Filter by Project:</label>
          <select value={filterProject} onChange={(e) => setFilterProject(e.target.value === 'all' ? 'all' : parseInt(e.target.value))}>
            <option value="all">All Projects</option>
            {projects.map(project => (
              <option key={project.id} value={project.id}>{project.name}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Filter by Status:</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}>
            <option value="all">All Tasks</option>
            <option value="in_progress">In Progress</option>
            <option value="done">Done</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Sort by:</label>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)}>
            <option value="id">ID</option>
            <option value="project">Project</option>
            <option value="complexity">Complexity</option>
            <option value="progress">Progress</option>
          </select>
        </div>
      </div>

      {showCreateForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Create New Task</h3>
            <div className="form-group">
              <label>Project: *</label>
              <select
                value={newTask.project_id || ''}
                onChange={(e) => setNewTask({ ...newTask, project_id: e.target.value ? parseInt(e.target.value) : undefined })}
                required
              >
                <option value="">Select a project...</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            </div>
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
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Complexity:</label>
                <select
                  value={newTask.complexity}
                  onChange={(e) => setNewTask({ ...newTask, complexity: e.target.value as TaskComplexity })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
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
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Complexity:</label>
                <select
                  value={editingTask.complexity}
                  onChange={(e) => setEditingTask({ ...editingTask, complexity: e.target.value as TaskComplexity })}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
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

      {viewMode === 'flat' ? (
        // Flat list view with project column
        <div className="tasks-table">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Project</th>
                <th>Title</th>
                <th>Status</th>
                <th>Complexity</th>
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
                    <div className="project-badge">
                      {task.project_name || 'Unassigned'}
                    </div>
                  </td>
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
                    <span className="badge" style={{ backgroundColor: getComplexityColor(task.complexity) }}>
                      {task.complexity.toUpperCase()}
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
      ) : (
        // Grouped by project view
        <div className="tasks-grouped">
          {Object.entries(groupedTasks).map(([projectName, projectTasks]) => (
            <div key={projectName} className="project-group">
              <div className="project-group-header">
                <h3>
                  📁 {projectName}
                  <span className="task-count">({projectTasks.length} tasks)</span>
                </h3>
              </div>
              <div className="tasks-table">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Status</th>
                      <th>Complexity</th>
                      <th>Assignee</th>
                      <th>Progress</th>
                      <th>Dates</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectTasks.map(task => (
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
                          <span className="badge" style={{ backgroundColor: getComplexityColor(task.complexity) }}>
                            {task.complexity.toUpperCase()}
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
            </div>
          ))}
        </div>
      )}

      <div className="task-summary">
        <div className="summary-card">
          <h4>Total Tasks</h4>
          <div className="summary-value">{tasks.length}</div>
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

