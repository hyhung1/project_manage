import { useState, useMemo, useEffect } from 'react';
import { Task, TaskCreate, TaskStatus, TaskComplexity, TaskUpdate, Project, ProjectCreate, ProjectType } from '../types';

interface TaskManagementProps {
  tasks: Task[];
  projects: Project[];
  onUpdateTask: (taskId: number, updates: TaskUpdate) => Promise<void>;
  onCreateTask: (taskData: TaskCreate) => Promise<void>;
  onDeleteTask: (taskId: number) => Promise<void>;
  onCreateProject: (projectData: ProjectCreate) => Promise<void>;
  onDeleteProject: (projectId: number) => Promise<void>;
  onUpdateProject: (projectId: number, projectData: ProjectCreate) => Promise<void>;
}

type FilterStatus = 'all' | TaskStatus;
type SortBy = 'id' | 'complexity' | 'progress' | 'project';
type ViewMode = 'flat' | 'grouped';

const Modal = ({ children, onClose }: { children: React.ReactNode; onClose: () => void }) => (
  <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-[1000]" onClick={onClose}>
    <div className="bg-white p-8 rounded-xl max-w-2xl w-[90%] max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  </div>
);

const TaskManagement = ({ tasks, projects, onUpdateTask, onCreateTask, onDeleteTask, onCreateProject, onDeleteProject, onUpdateProject }: TaskManagementProps) => {
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [showCreateProjectForm, setShowCreateProjectForm] = useState<boolean>(false);
  const [showCreateMenu, setShowCreateMenu] = useState<boolean>(false);
  const [showDeleteMenu, setShowDeleteMenu] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterProject, setFilterProject] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortBy>('id');
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  
  // Load collapsed projects from localStorage
  const [collapsedProjects, setCollapsedProjects] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('collapsedProjects');
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading collapsed projects:', error);
    }
    return new Set();
  });

  // Save collapsed projects to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('collapsedProjects', JSON.stringify(Array.from(collapsedProjects)));
    } catch (error) {
      console.error('Error saving collapsed projects:', error);
    }
  }, [collapsedProjects]);

  const formatDateForInput = (dateStr: string): string => {
    if (!dateStr) return '';
    return dateStr.replace(/-/g, '/');
  };

  const formatDateForBackend = (dateStr: string): string => {
    if (!dateStr) return '';
    return dateStr.replace(/\//g, '-');
  };

  const handleDateInput = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (value: string) => void
  ) => {
    const input = e.target;
    const value = input.value;
    const cursorPos = input.selectionStart || 0;
    
    // Just remove invalid characters but keep the structure
    let cleaned = value.replace(/[^\d/]/g, '');
    
    // Limit to dd/mm/yyyy format (10 chars max)
    if (cleaned.length > 10) {
      cleaned = cleaned.substring(0, 10);
    }
    
    setter(cleaned);
    
    // Restore cursor position
    requestAnimationFrame(() => {
      if (input) {
        input.setSelectionRange(cursorPos, cursorPos);
      }
    });
  };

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

  const [newProject, setNewProject] = useState<ProjectCreate>({
    name: '',
    description: '',
    type: 'Budgetary',
    start_date: '',
    end_date: ''
  });

  const handleCreateTask = () => {
    if (newTask.project_id) {
      const project = projects.find(p => p.id === newTask.project_id);
      if (project) {
        newTask.project_name = project.name;
      }
    }
    const taskToCreate = {
      ...newTask,
      start_date: formatDateForBackend(newTask.start_date),
      end_date: formatDateForBackend(newTask.end_date)
    };
    onCreateTask(taskToCreate);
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
    // Round progress to nearest 10% increment and ensure it's between 0-100
    let roundedProgress = Math.round(task.progress / 10) * 10;
    roundedProgress = Math.max(0, Math.min(100, roundedProgress));
    
    setEditingTask({
      ...task,
      progress: roundedProgress,
      start_date: formatDateForInput(task.start_date),
      end_date: formatDateForInput(task.end_date)
    });
  };

  const handleSaveEdit = () => {
    if (editingTask) {
      const updates: TaskUpdate = {
        ...editingTask,
        start_date: formatDateForBackend(editingTask.start_date),
        end_date: formatDateForBackend(editingTask.end_date),
        // Auto-set progress to 100% if status is done
        progress: editingTask.status === 'done' ? 100 : editingTask.progress
      };
      onUpdateTask(editingTask.id, updates);
      setEditingTask(null);
    }
  };

  const handleCreateProject = async () => {
    const projectToCreate = {
      ...newProject,
      start_date: formatDateForBackend(newProject.start_date),
      end_date: formatDateForBackend(newProject.end_date)
    };
    await onCreateProject(projectToCreate);
    setNewProject({
      name: '',
      description: '',
      type: 'Budgetary',
      start_date: '',
      end_date: ''
    });
    setShowCreateProjectForm(false);
    alert(`Project "${projectToCreate.name}" created successfully! You can now create tasks for this project.`);
  };

  const handleEditProject = (project: Project) => {
    setEditingProject({
      ...project,
      start_date: formatDateForInput(project.start_date),
      end_date: formatDateForInput(project.end_date)
    });
  };

  const handleSaveProjectEdit = async () => {
    if (editingProject) {
      const projectData: ProjectCreate = {
        name: editingProject.name,
        description: editingProject.description,
        type: editingProject.type,
        start_date: formatDateForBackend(editingProject.start_date),
        end_date: formatDateForBackend(editingProject.end_date)
      };
      await onUpdateProject(editingProject.id, projectData);
      setEditingProject(null);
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

  const groupedTasks = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    
    // First, initialize all projects (even empty ones)
    projects.forEach(project => {
      groups[project.name] = [];
    });
    
    // Then, add tasks to their respective project groups
    filteredTasks.forEach(task => {
      const projectKey = task.project_name || 'Unassigned';
      if (!groups[projectKey]) {
        groups[projectKey] = [];
      }
      groups[projectKey].push(task);
    });
    
    return groups;
  }, [filteredTasks, projects]);

  // Helper function to get task number within its project
  const getTaskNumber = (task: Task): number => {
    const projectTasks = tasks.filter(t => t.project_id === task.project_id).sort((a, b) => a.id - b.id);
    return projectTasks.findIndex(t => t.id === task.id) + 1;
  };

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="flex justify-between items-center gap-8 mb-8 p-4 bg-gray-50 rounded-lg flex-wrap">
        <div className="flex gap-8 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-600">View:</label>
            <select value={viewMode} onChange={(e) => setViewMode(e.target.value as ViewMode)} className="px-4 py-2 border border-gray-300 rounded-md text-base cursor-pointer bg-white">
              <option value="grouped">Grouped by Project</option>
              <option value="flat">Flat List</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-600">Filter by Project:</label>
            <select value={filterProject} onChange={(e) => setFilterProject(e.target.value === 'all' ? 'all' : parseInt(e.target.value))} className="px-4 py-2 border border-gray-300 rounded-md text-base cursor-pointer bg-white">
              <option value="all">All Projects ({projects.length})</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-600">Filter by Status:</label>
            <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as FilterStatus)} className="px-4 py-2 border border-gray-300 rounded-md text-base cursor-pointer bg-white">
              <option value="all">All Tasks</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="font-medium text-gray-600">Sort by:</label>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortBy)} className="px-4 py-2 border border-gray-300 rounded-md text-base cursor-pointer bg-white">
              <option value="id">ID</option>
              <option value="project">Project</option>
              <option value="complexity">Complexity</option>
              <option value="progress">Progress</option>
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="relative">
            <button 
              className="bg-gradient-primary text-white px-6 py-3 rounded-lg font-semibold shadow-md flex items-center gap-2" 
              onClick={() => setShowCreateMenu(!showCreateMenu)}
            >
              + Create New
              <span className="text-sm">▼</span>
            </button>
            {showCreateMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowCreateMenu(false)}></div>
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20">
                  <button 
                    className="w-full text-left px-4 py-3 hover:bg-gray-100 transition-colors text-gray-800 font-medium flex items-center gap-3"
                    onClick={() => {
                      setShowCreateProjectForm(true);
                      setShowCreateMenu(false);
                    }}
                  >
                    <span className="text-xl">📁</span>
                    <span>Create New Project</span>
                  </button>
                  <button 
                    className="w-full text-left px-4 py-3 hover:bg-gray-100 transition-colors text-gray-800 font-medium flex items-center gap-3"
                    onClick={() => {
                      setShowCreateForm(true);
                      setShowCreateMenu(false);
                    }}
                  >
                    <span className="text-xl">📝</span>
                    <span>Create New Task</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="relative">
            <button 
              className="bg-red-500 text-white px-6 py-3 rounded-lg font-semibold shadow-md flex items-center gap-2" 
              onClick={() => setShowDeleteMenu(!showDeleteMenu)}
            >
              🗑️ Delete Project
              <span className="text-sm">▼</span>
            </button>
            {showDeleteMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowDeleteMenu(false)}></div>
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-20 max-h-[300px] overflow-y-auto">
                  {projects.length === 0 ? (
                    <div className="px-4 py-3 text-gray-500 text-sm">No projects available</div>
                  ) : (
                    projects.map(project => (
                      <button 
                        key={project.id}
                        className="w-full text-left px-4 py-3 hover:bg-red-50 transition-colors text-gray-800 font-medium flex items-center gap-3"
                        onClick={() => {
                          if (window.confirm(`Are you sure you want to delete "${project.name}"?`)) {
                            onDeleteProject(project.id);
                          }
                          setShowDeleteMenu(false);
                        }}
                      >
                        <span className="text-xl">📁</span>
                        <span className="flex-1">{project.name}</span>
                        <span className="text-red-500 text-xs">🗑️</span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {showCreateProjectForm && (
        <Modal onClose={() => setShowCreateProjectForm(false)}>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateProject(); }}>
          <h3 className="mb-6 text-gray-800 text-2xl font-bold">Create New Project</h3>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project Name: *</label>
            <input type="text" value={newProject.name} onChange={(e) => setNewProject({ ...newProject, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} required autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Description:</label>
            <textarea value={newProject.description} onChange={(e) => setNewProject({ ...newProject, description: e.target.value })} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary min-h-[50px] resize-y" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project Type: *</label>
            <select value={newProject.type} onChange={(e) => setNewProject({ ...newProject, type: e.target.value as ProjectType })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
              <option value="Budgetary">Budgetary</option>
              <option value="EPC Bidding">EPC Bidding</option>
              <option value="Awarded">Awarded</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newProject.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewProject({ ...newProject, start_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newProject.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewProject({ ...newProject, end_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
          </div>
          <div className="flex gap-4 justify-end mt-8">
            <button type="button" className="bg-gray-100 text-gray-800 border border-gray-300 px-6 py-3 rounded-lg text-base cursor-pointer font-semibold" onClick={() => setShowCreateProjectForm(false)}>
              Cancel
            </button>
            <button type="submit" className="bg-gradient-primary text-white px-6 py-3 rounded-lg text-base cursor-pointer font-semibold shadow-md">
              Create Project
            </button>
          </div>
          </form>
        </Modal>
      )}

      {showCreateForm && (
        <Modal onClose={() => setShowCreateForm(false)}>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateTask(); }}>
          <h3 className="mb-6 text-gray-800 text-2xl font-bold">Create New Task</h3>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project: * <span className="text-xs text-gray-500">({projects.length} projects available)</span></label>
            <select value={newTask.project_id || ''} onChange={(e) => setNewTask({ ...newTask, project_id: e.target.value ? parseInt(e.target.value) : undefined })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
              <option value="">Select a project...</option>
              {projects.map(project => (
                <option key={project.id} value={project.id}>{project.name}</option>
              ))}
            </select>
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Title:</label>
            <input type="text" value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Description:</label>
            <textarea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary min-h-[50px] resize-y" />
          </div>
          <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: '0.8fr 0.8fr 1.4fr' }}>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Status:</label>
              <select 
                value={newTask.status} 
                onChange={(e) => {
                  const newStatus = e.target.value as TaskStatus;
                  setNewTask({ 
                    ...newTask, 
                    status: newStatus,
                    // Auto-set progress to 100% when status is done
                    progress: newStatus === 'done' ? 100 : newTask.progress
                  });
                }} 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary"
              >
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Complexity:</label>
              <select value={newTask.complexity} onChange={(e) => setNewTask({ ...newTask, complexity: e.target.value as TaskComplexity })} className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Assignee:</label>
              <input type="text" value={newTask.assignee} onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
            </div>
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Progress: {newTask.progress}%</label>
            <input type="range" min="0" max="100" step="10" value={newTask.progress} onChange={(e) => setNewTask({ ...newTask, progress: parseInt(e.target.value) })} className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newTask.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewTask({ ...newTask, start_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newTask.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewTask({ ...newTask, end_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
          </div>
          <div className="flex gap-4 justify-end mt-8">
            <button type="button" className="bg-gray-100 text-gray-800 border border-gray-300 px-6 py-3 rounded-lg text-base cursor-pointer font-semibold" onClick={() => setShowCreateForm(false)}>
              Cancel
            </button>
            <button type="submit" className="bg-gradient-primary text-white px-6 py-3 rounded-lg text-base cursor-pointer font-semibold shadow-md">
              Create Task
            </button>
          </div>
          </form>
        </Modal>
      )}

      {editingTask && (
        <Modal onClose={() => setEditingTask(null)}>
          <form onSubmit={(e) => { e.preventDefault(); handleSaveEdit(); }}>
          <h3 className="mb-6 text-gray-800 text-2xl font-bold">Edit Task</h3>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Title:</label>
            <input type="text" value={editingTask.title} onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Description:</label>
            <textarea value={editingTask.description} onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary min-h-[50px] resize-y" />
          </div>
          <div className="grid gap-4 mb-6" style={{ gridTemplateColumns: '0.8fr 0.8fr 1.4fr' }}>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Status:</label>
              <select 
                value={editingTask.status} 
                onChange={(e) => {
                  const newStatus = e.target.value as TaskStatus;
                  setEditingTask({ 
                    ...editingTask, 
                    status: newStatus,
                    // Auto-set progress to 100% when status is done
                    progress: newStatus === 'done' ? 100 : editingTask.progress
                  });
                }} 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary"
              >
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Complexity:</label>
              <select value={editingTask.complexity} onChange={(e) => setEditingTask({ ...editingTask, complexity: e.target.value as TaskComplexity })} className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Assignee:</label>
              <input type="text" value={editingTask.assignee} onChange={(e) => setEditingTask({ ...editingTask, assignee: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingTask.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingTask({ ...editingTask, start_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingTask.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingTask({ ...editingTask, end_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Progress: {editingTask.progress}%</label>
            <input type="range" min="0" max="100" step="10" value={editingTask.progress} onChange={(e) => setEditingTask({ ...editingTask, progress: parseInt(e.target.value) })} className="w-full" />
          </div>
          <div className="flex gap-4 justify-end mt-8">
            <button type="button" className="bg-gray-100 text-gray-800 border border-gray-300 px-6 py-3 rounded-lg text-base cursor-pointer font-semibold" onClick={() => setEditingTask(null)}>
              Cancel
            </button>
            <button type="submit" className="bg-gradient-primary text-white px-6 py-3 rounded-lg text-base cursor-pointer font-semibold shadow-md">
              Save Changes
            </button>
          </div>
          </form>
        </Modal>
      )}

      {editingProject && (
        <Modal onClose={() => setEditingProject(null)}>
          <form onSubmit={(e) => { e.preventDefault(); handleSaveProjectEdit(); }}>
          <h3 className="mb-6 text-gray-800 text-2xl font-bold">Edit Project</h3>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project Name: *</label>
            <input type="text" value={editingProject.name} onChange={(e) => setEditingProject({ ...editingProject, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} required autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Description:</label>
            <textarea value={editingProject.description} onChange={(e) => setEditingProject({ ...editingProject, description: e.target.value })} autoComplete="off" className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary min-h-[50px] resize-y" />
          </div>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project Type: *</label>
            <select value={editingProject.type} onChange={(e) => setEditingProject({ ...editingProject, type: e.target.value as ProjectType })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
              <option value="Budgetary">Budgetary</option>
              <option value="EPC Bidding">EPC Bidding</option>
              <option value="Awarded">Awarded</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingProject.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingProject({ ...editingProject, start_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingProject.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingProject({ ...editingProject, end_date: val }))} 
                onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                maxLength={10}
                autoComplete="off" 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
          </div>
          <div className="flex gap-4 justify-end mt-8">
            <button type="button" className="bg-gray-100 text-gray-800 border border-gray-300 px-6 py-3 rounded-lg text-base cursor-pointer font-semibold" onClick={() => setEditingProject(null)}>
              Cancel
            </button>
            <button type="submit" className="bg-gradient-primary text-white px-6 py-3 rounded-lg text-base cursor-pointer font-semibold shadow-md">
              Save Changes
            </button>
          </div>
          </form>
        </Modal>
      )}

      {viewMode === 'flat' ? (
        <div className="overflow-x-auto mb-8">
          <table className="w-full border-collapse min-w-[1200px]">
            <thead className="bg-gradient-primary text-white">
              <tr>
                <th className="p-4 text-center font-semibold text-sm uppercase tracking-wider">Task #</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Project</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Title</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Status</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Complexity</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Assignee</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Progress</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Dates</th>
                <th className="p-4 text-left font-semibold text-sm uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTasks.map(task => (
                <tr key={task.id} className="border-b border-gray-200 transition-colors hover:bg-gray-50">
                  <td className="p-3 align-top text-center">{getTaskNumber(task)}</td>
                  <td className="p-3 align-top">
                    <div className="bg-gradient-primary text-white px-4 py-2 rounded-md text-sm font-semibold inline-block max-w-[200px] overflow-hidden text-ellipsis whitespace-nowrap">
                      {task.project_name || 'Unassigned'}
                    </div>
                  </td>
                  <td className="p-3 align-top">
                    <div className="font-semibold text-gray-800 mb-1">{task.title}</div>
                    <div className="text-sm text-gray-600 mt-1">{task.description}</div>
                  </td>
                  <td className="p-3 align-top">
                    <span className="inline-block px-3 py-1 rounded-xl text-xs font-semibold text-white uppercase" style={{ backgroundColor: getStatusColor(task.status) }}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="p-3 align-top">
                    <span className="inline-block px-3 py-1 rounded-xl text-xs font-semibold text-white uppercase" style={{ backgroundColor: getComplexityColor(task.complexity) }}>
                      {task.complexity}
                    </span>
                  </td>
                  <td className="p-3 align-top">{task.assignee}</td>
                  <td className="p-3 align-top">
                    <div className="relative w-[100px] h-6 bg-gray-300 rounded-xl overflow-hidden">
                      <div className="h-full bg-gradient-primary transition-all" style={{ width: `${task.progress}%` }}></div>
                      <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-semibold text-white drop-shadow">{task.progress}%</span>
                    </div>
                  </td>
                  <td className="p-3 align-top text-sm text-gray-600">
                    <div className="mb-1"><span className="font-bold">Start:</span> {task.start_date}</div>
                    <div><span className="font-bold">End:</span> {task.end_date}</div>
                  </td>
                  <td className="p-3 align-top">
                    <div className="flex gap-2">
                      <button className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer" onClick={() => handleEditTask(task)}>
                        ✏️ Edit
                      </button>
                      <button className="bg-red-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer" onClick={() => onDeleteTask(task.id)}>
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
        <div className="mb-8">
          {Object.entries(groupedTasks).map(([projectName, projectTasks]) => {
            const project = projects.find(p => p.name === projectName);
            
            // Calculate total days
            const calculateTotalDays = (startDate: string, endDate: string): number => {
              const [startDay, startMonth, startYear] = startDate.split('-').map(Number);
              const [endDay, endMonth, endYear] = endDate.split('-').map(Number);
              const start = new Date(startYear, startMonth - 1, startDay);
              const end = new Date(endYear, endMonth - 1, endDay);
              const diffTime = Math.abs(end.getTime() - start.getTime());
              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
              return diffDays;
            };
            
            // Calculate project stats
            const total = projectTasks.length;
            const completed = projectTasks.filter(t => t.status === 'done').length;
            const inProgress = projectTasks.filter(t => t.status === 'in_progress').length;
            const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
            
            const isCollapsed = collapsedProjects.has(projectName);
            const toggleCollapse = () => {
              const newCollapsed = new Set(collapsedProjects);
              if (isCollapsed) {
                newCollapsed.delete(projectName);
              } else {
                newCollapsed.add(projectName);
              }
              setCollapsedProjects(newCollapsed);
            };
            
            return (
            <div key={projectName} className="mb-8 border border-gray-300 rounded-xl overflow-hidden bg-white">
              <div className="bg-gradient-primary px-6 py-4 text-white grid grid-cols-[1fr_auto_1fr] gap-6 items-start">
                <div>
                  <h3 className="m-0 text-xl flex items-center gap-3">
                    📁 {projectName}
                    <span className="text-base font-normal opacity-90 bg-white/20 px-3 py-1 rounded-xl">({projectTasks.length} tasks)</span>
                  </h3>
                  {project && project.start_date && project.end_date && (
                    <div className="text-base font-normal opacity-90 mt-1 flex items-center gap-4">
                      <button 
                        onClick={toggleCollapse}
                        className="text-white hover:text-gray-200 transition-all text-xl bg-white/10 w-8 h-8 rounded-full flex items-center justify-center leading-none"
                        title={isCollapsed ? "Expand tasks" : "Collapse tasks"}
                      >
                        <span className="block">{isCollapsed ? '>' : 'v'}</span>
                      </button>
                      <span>{project.start_date} → {project.end_date} <span className="font-bold ml-4">(Total days: {calculateTotalDays(project.start_date, project.end_date)} days)</span></span>
                    </div>
                  )}
                </div>
                <div className="p-3 bg-white/10 rounded-md w-[600px]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-white text-sm">Overall Progress</span>
                    <span className="font-bold text-white text-base">{completionRate}%</span>
                  </div>
                  <div className="h-1.5 bg-white/30 rounded-full overflow-hidden mb-2">
                    <div 
                      className="h-full rounded-full transition-all" 
                      style={{ 
                        width: `${completionRate}%`,
                        backgroundColor: completionRate === 100 ? '#4caf50' : '#ffffff'
                      }}
                    ></div>
                  </div>
                  <div className="flex gap-3 text-xs text-white">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-400"></span>
                      {completed} Completed
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                      {inProgress} In Progress
                    </span>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  {project && projectName !== 'Unassigned' && (
                    <>
                      <button 
                        className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap"
                        onClick={() => handleEditProject(project)}
                        title="Edit Project"
                      >
                        ✏️ Edit Project
                      </button>
                      <button 
                        className="bg-green-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap"
                        onClick={() => {
                          setNewTask({ ...newTask, project_id: project.id });
                          setShowCreateForm(true);
                        }}
                        title="Create New Task"
                      >
                        📝 Create New Task
                      </button>
                    </>
                  )}
                </div>
              </div>
              {!isCollapsed && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[1100px]">
                  <thead className="bg-indigo-700 text-white">
                    <tr>
                      <th className="py-4 pr-4 text-center font-semibold text-sm uppercase tracking-wider -ml-2">Task #</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Title</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Status</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Complexity</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Assignee</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Progress</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Dates</th>
                      <th className="py-4 pr-4 text-left font-semibold text-sm uppercase tracking-wider -ml-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projectTasks.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-gray-400">
                          <div className="flex flex-col items-center gap-2">
                            <span className="text-4xl">📋</span>
                            <p className="text-base font-medium">No tasks yet in this project</p>
                            <p className="text-sm">Click "+ Create New" → "Create New Task" to add tasks</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      projectTasks.map((task, index) => (
                        <tr key={task.id} className="border-b border-gray-200 transition-colors hover:bg-gray-50">
                          <td className="py-3 pr-3 align-top text-center"><div className="-ml-2">{index + 1}</div></td>
                          <td className="py-3 pr-3 align-top">
                            <div className="-ml-2">
                              <div className="font-semibold text-gray-800 mb-1">{task.title}</div>
                              <div className="text-sm text-gray-600 mt-1">{task.description}</div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <div className="-ml-2">
                              <span className="inline-block px-3 py-1 rounded-xl text-xs font-semibold text-white uppercase" style={{ backgroundColor: getStatusColor(task.status) }}>
                                {task.status.replace('_', ' ')}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <div className="-ml-2">
                              <span className="inline-block px-3 py-1 rounded-xl text-xs font-semibold text-white uppercase" style={{ backgroundColor: getComplexityColor(task.complexity) }}>
                                {task.complexity}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top"><div className="-ml-2">{task.assignee}</div></td>
                          <td className="py-3 pr-3 align-top">
                            <div className="-ml-2">
                              <div className="relative w-[100px] h-6 bg-gray-300 rounded-xl overflow-hidden">
                                <div className="h-full bg-gradient-primary transition-all" style={{ width: `${task.progress}%` }}></div>
                                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-xs font-semibold text-white drop-shadow">{task.progress}%</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top text-sm text-gray-600">
                            <div className="-ml-2">
                              <div className="mb-1"><span className="font-bold">Start:</span> {task.start_date}</div>
                              <div><span className="font-bold">End:</span> {task.end_date}</div>
                            </div>
                          </td>
                          <td className="py-3 pr-3 align-top">
                            <div className="-ml-2">
                              <div className="flex gap-2">
                                <button className="bg-blue-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer" onClick={() => handleEditTask(task)}>
                                  ✏️ Edit
                                </button>
                                <button className="bg-red-500 text-white px-4 py-2 rounded-md text-sm cursor-pointer" onClick={() => onDeleteTask(task.id)}>
                                  🗑️ Delete
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              )}
            </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4 mt-8">
        <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white text-center">
          <h4 className="text-sm uppercase tracking-wider mb-2 opacity-90">Total Tasks</h4>
          <div className="text-3xl font-bold">{tasks.length}</div>
        </div>
        <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white text-center">
          <h4 className="text-sm uppercase tracking-wider mb-2 opacity-90">In Progress</h4>
          <div className="text-3xl font-bold">{tasks.filter(t => t.status === 'in_progress').length}</div>
        </div>
        <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white text-center">
          <h4 className="text-sm uppercase tracking-wider mb-2 opacity-90">Completed</h4>
          <div className="text-3xl font-bold">{tasks.filter(t => t.status === 'done').length}</div>
        </div>
      </div>
    </div>
  );
};

export default TaskManagement;
