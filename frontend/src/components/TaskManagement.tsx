import { useState, useMemo, useEffect } from 'react';
import { Task, TaskCreate, TaskStatus, TaskComplexity, TaskUpdate, Project, ProjectCreate, ProjectType, ProjectStatus } from '../types';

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
  const [showDeleteMenu, setShowDeleteMenu] = useState<boolean>(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');
  const [filterType, setFilterType] = useState<ProjectType | 'all'>('all');
  const [selectedProjects, setSelectedProjects] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<SortBy>('id');
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  const [isProjectLocked, setIsProjectLocked] = useState<boolean>(false);
  const [showProjectDropdown, setShowProjectDropdown] = useState<boolean>(false);
  const [projectSearchQuery, setProjectSearchQuery] = useState<string>('');
  const [showViewDropdown, setShowViewDropdown] = useState<boolean>(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState<boolean>(false);
  const [currentRevisions, setCurrentRevisions] = useState<Record<number, string>>({});
  const [showDeleteRevisionModal, setShowDeleteRevisionModal] = useState<boolean>(false);
  const [deletingProjectId, setDeletingProjectId] = useState<number | null>(null);
  const [filterRevision, setFilterRevision] = useState<string | 'all'>('all');
  const [showRevisionDropdown, setShowRevisionDropdown] = useState<boolean>(false);
  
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

  const handleDateKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    currentValue: string,
    setter: (value: string) => void
  ) => {
    const input = e.currentTarget;
    const cursorPos = input.selectionStart || 0;
    
    // Handle backspace
    if (e.key === 'Backspace' && cursorPos > 0) {
      e.preventDefault();
      
      const parts = currentValue.split('/');
      let day = parts[0] || '';
      let month = parts[1] || '';
      let year = parts[2] || '';
      
      let newCursor = cursorPos - 1;
      
      // Determine what to delete based on cursor position
      if (cursorPos <= 2) {
        // In day field
        day = day.substring(0, cursorPos - 1) + day.substring(cursorPos);
        newCursor = Math.max(0, cursorPos - 1);
      } else if (cursorPos === 3) {
        // On first slash - delete from day
        day = day.substring(0, day.length - 1);
        newCursor = day.length;
      } else if (cursorPos >= 4 && cursorPos <= 5) {
        // In month field (positions 3-4 in formatted string, accounting for slash at 2)
        const monthPos = cursorPos - 3;
        month = month.substring(0, monthPos - 1) + month.substring(monthPos);
        newCursor = (day ? day.length + 1 : 0) + Math.max(0, monthPos - 1);
      } else if (cursorPos === 6) {
        // On second slash - delete from month
        month = month.substring(0, month.length - 1);
        newCursor = (day ? day.length + 1 : 0) + month.length;
      } else if (cursorPos >= 7) {
        // In year field
        // Calculate where year starts in current formatted value
        // Need to account for the actual structure: could be "dd/mm/yyyy", "/mm/yyyy", "dd//yyyy", or "//yyyy"
        let yearStartInCurrent = 0;
        if (day) {
          yearStartInCurrent = day.length + 1; // "dd/"
          if (month) yearStartInCurrent += month.length + 1; // "dd/mm/"
        } else if (month) {
          yearStartInCurrent = 1 + month.length + 1; // "/mm/"
        } else {
          yearStartInCurrent = 2; // "//"
        }
        
        const posInYear = cursorPos - yearStartInCurrent;
        year = year.substring(0, posInYear - 1) + year.substring(posInYear);
        const posInYearAfterDelete = Math.max(0, posInYear - 1);
        
        // Calculate where cursor should be in the new formatted string
        let yearStartInNew = 0;
        if (day) {
          yearStartInNew = day.length + 1;
          if (month) yearStartInNew += month.length + 1;
        } else if (month) {
          yearStartInNew = 1 + month.length + 1;
        } else {
          yearStartInNew = 2;
        }
        
        newCursor = yearStartInNew + posInYearAfterDelete;
      }
      
      // Build formatted value - keep slashes even if day is empty
      let formatted = '';
      if (day || month || year) {
        formatted = day;
        if (month || year) {
          formatted += '/' + month;
          if (year) {
            formatted += '/' + year;
          }
        }
      }
      
      setter(formatted);
      
      requestAnimationFrame(() => {
        input.setSelectionRange(newCursor, newCursor);
      });
    }
    // Handle Delete key
    else if (e.key === 'Delete' && cursorPos < currentValue.length) {
      e.preventDefault();
      
      const parts = currentValue.split('/');
      let day = parts[0] || '';
      let month = parts[1] || '';
      let year = parts[2] || '';
      
      let newCursor = cursorPos;
      
      // Determine what to delete based on cursor position
      if (cursorPos < 2) {
        // In day field
        day = day.substring(0, cursorPos) + day.substring(cursorPos + 1);
      } else if (cursorPos === 2) {
        // On first slash - delete first char of month
        month = month.substring(1);
      } else if (cursorPos >= 3 && cursorPos < 5) {
        // In month field
        const monthPos = cursorPos - 3;
        month = month.substring(0, monthPos) + month.substring(monthPos + 1);
      } else if (cursorPos === 5) {
        // On second slash - delete first char of year
        year = year.substring(1);
      } else if (cursorPos >= 6) {
        // In year field
        // Calculate where year starts in current formatted value
        let yearStartInCurrent = 0;
        if (day) {
          yearStartInCurrent = day.length + 1;
          if (month) yearStartInCurrent += month.length + 1;
        } else if (month) {
          yearStartInCurrent = 1 + month.length + 1;
        } else {
          yearStartInCurrent = 2;
        }
        
        const posInYear = cursorPos - yearStartInCurrent;
        year = year.substring(0, posInYear) + year.substring(posInYear + 1);
        // Cursor stays at same position within year for Delete key
        newCursor = cursorPos;
      }
      
      // Build formatted value - keep slashes even if day is empty
      let formatted = '';
      if (day || month || year) {
        formatted = day;
        if (month || year) {
          formatted += '/' + month;
          if (year) {
            formatted += '/' + year;
          }
        }
      }
      
      setter(formatted);
      
      requestAnimationFrame(() => {
        input.setSelectionRange(newCursor, newCursor);
      });
    }
  };

  const handleDateClick = (e: React.MouseEvent<HTMLInputElement>) => {
    const input = e.currentTarget;
    const cursorPos = input.selectionStart || 0;
    input.dataset.lastCursorPos = cursorPos.toString();
  };

  const handleDateInput = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (value: string) => void
  ) => {
    const input = e.target;
    const value = input.value;
    const prevValue = input.dataset.prevValue || '';
    // Get current cursor position from the input element directly
    const currentCursorPos = input.selectionStart || 0;
    const lastCursorPos = parseInt(input.dataset.lastCursorPos || currentCursorPos.toString());
    
    // Determine which field user was in based on cursor position
    let editingField = 'day';
    const cursorForDetection = currentCursorPos || lastCursorPos;
    
    if (cursorForDetection <= 2) {
      editingField = 'day';
    } else if (cursorForDetection >= 3 && cursorForDetection <= 5) {
      editingField = 'month';
    } else if (cursorForDetection >= 6) {
      editingField = 'year';
    }
    
    // Parse current value into fields
    const parts = value.split('/');
    
    // Extract and clean each part (only digits)
    let day = (parts[0] || '').replace(/\D/g, '').substring(0, 2);
    let month = (parts[1] || '').replace(/\D/g, '').substring(0, 2);
    let year = (parts[2] || '').replace(/\D/g, '').substring(0, 4);
    
    // Auto-add slashes when reaching field limits
    if (day.length === 2 && editingField === 'day') {
      editingField = 'month';
    }
    if (month.length === 2 && editingField === 'month') {
      editingField = 'year';
    }
    
    // Build formatted string - automatically add slashes when needed
    let formatted = '';
    if (day || month || year) {
      formatted = day;
      // Add slash after day if day is 2 digits, even if month is empty
      if (day.length === 2 || month || year) {
        formatted += '/' + month;
        // Add slash after month if month is 2 digits, even if year is empty
        if (month.length === 2 || year) {
          formatted += '/' + year;
        }
      }
    }
    
    // Calculate cursor position based on which field is being edited
    let newCursorPos;
    if (editingField === 'day') {
      newCursorPos = day.length;
    } else if (editingField === 'month') {
      const monthStart = (day ? day.length : 0) + 1;
      newCursorPos = monthStart + month.length;
    } else { // year
      // Calculate where year field starts
      let yearStart = 0;
      if (day) {
        yearStart = day.length + 1;
        if (month) yearStart += month.length + 1;
        else yearStart += 1; // extra slash when month is empty: "dd//yyyy"
      } else if (month) {
        yearStart = 1 + month.length + 1; // "/mm/yyyy"
      } else {
        yearStart = 2; // "//yyyy"
      }
      newCursorPos = yearStart + year.length;
    }
    
    input.dataset.prevValue = formatted;
    input.dataset.lastCursorPos = newCursorPos.toString();
    
    setter(formatted);
    
    // Set cursor at the end of the edited field
    requestAnimationFrame(() => {
      if (input) {
        input.setSelectionRange(newCursorPos, newCursorPos);
      }
    });
  };

  // Validate date format and values
  const isValidDate = (dateStr: string): boolean => {
    if (!dateStr || dateStr.length !== 10) return false;
    
    const parts = dateStr.split('/');
    if (parts.length !== 3) return false;
    
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const year = parseInt(parts[2], 10);
    
    // Check if parts are numbers
    if (isNaN(day) || isNaN(month) || isNaN(year)) return false;
    
    // Check ranges
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;
    if (year < 1900 || year > 2100) return false;
    
    // Check days in month
    const daysInMonth = new Date(year, month, 0).getDate();
    if (day > daysInMonth) return false;
    
    return true;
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
    project_name: undefined,
    revision: 'Rev0'
  });

  const [newProject, setNewProject] = useState<ProjectCreate>({
    name: '',
    description: '',
    type: 'Budgetary',
    status: 'On-going',
    revision: 'Rev0',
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
      project_name: undefined,
      revision: 'Rev0'
    });
    setShowCreateForm(false);
    setIsProjectLocked(false);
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
    // Validate that start_date and end_date are filled
    if (!newProject.start_date || !newProject.end_date) {
      alert('Please fill in both Start Date and End Date fields.');
      return;
    }
    
    // Validate date format and values
    if (!isValidDate(newProject.start_date)) {
      alert('Please enter a valid Start Date in dd/mm/yyyy format (e.g., 05/11/2025).');
      return;
    }
    
    if (!isValidDate(newProject.end_date)) {
      alert('Please enter a valid End Date in dd/mm/yyyy format (e.g., 19/11/2025).');
      return;
    }
    
    const projectToCreate = {
      ...newProject,
      start_date: formatDateForBackend(newProject.start_date),
      end_date: formatDateForBackend(newProject.end_date)
    };
    await onCreateProject(projectToCreate);
    const createdProjectName = projectToCreate.name;
    setNewProject({
      name: '',
      description: '',
      type: 'Budgetary',
      status: 'On-going',
      revision: 'Rev0',
      start_date: '',
      end_date: ''
    });
    setShowCreateProjectForm(false);
    alert(`Project "${createdProjectName}" created successfully! You can now create tasks for this project.`);
    
    // Scroll to the newly created project after a short delay
    setTimeout(() => {
      const projectElement = document.getElementById(`project-${createdProjectName}`);
      if (projectElement) {
        projectElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        // Add a brief highlight effect
        projectElement.style.boxShadow = '0 0 0 4px rgba(99, 102, 241, 0.4)';
        setTimeout(() => {
          projectElement.style.boxShadow = '';
        }, 2000);
      }
    }, 300);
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
      // Validate date format and values
      if (!isValidDate(editingProject.start_date)) {
        alert('Please enter a valid Start Date in dd/mm/yyyy format (e.g., 05/11/2025).');
        return;
      }
      
      if (!isValidDate(editingProject.end_date)) {
        alert('Please enter a valid End Date in dd/mm/yyyy format (e.g., 19/11/2025).');
        return;
      }
      
      const projectData: ProjectCreate = {
        name: editingProject.name,
        description: editingProject.description,
        type: editingProject.type,
        status: editingProject.status,
        revision: editingProject.revision,
        start_date: formatDateForBackend(editingProject.start_date),
        end_date: formatDateForBackend(editingProject.end_date)
      };
      await onUpdateProject(editingProject.id, projectData);
      setEditingProject(null);
    }
  };

  // Helper functions for revision number
  const parseRevisionNumber = (revision: string): number => {
    const match = revision.match(/^Rev(\d+)$/i);
    return match ? parseInt(match[1], 10) : 0;
  };

  const formatRevisionNumber = (num: number): string => {
    return `Rev${num}`;
  };

  const incrementRevision = (revision: string): string => {
    const currentNum = parseRevisionNumber(revision);
    return formatRevisionNumber(currentNum + 1);
  };

  const decrementRevision = (revision: string): string => {
    const currentNum = parseRevisionNumber(revision);
    return formatRevisionNumber(Math.max(0, currentNum - 1));
  };

  // Get all revisions that exist for a project
  const getProjectRevisions = (projectId: number): string[] => {
    const project = projects.find(p => p.id === projectId);
    const projectTasks = tasks.filter(t => t.project_id === projectId);
    const revisions = Array.from(new Set(projectTasks.map(t => t.revision)));
    
    // Always include the project's current revision even if it has no tasks
    if (project && !revisions.includes(project.revision)) {
      revisions.push(project.revision);
    }
    
    // Sort revisions by number
    return revisions.sort((a, b) => parseRevisionNumber(a) - parseRevisionNumber(b));
  };

  // Get current revision for a project (default to project's revision)
  const getCurrentRevision = (projectId: number): string => {
    const project = projects.find(p => p.id === projectId);
    const projectRevision = project?.revision || 'Rev0';
    
    // If we have a stored current revision for this project, use it
    if (currentRevisions[projectId]) {
      return currentRevisions[projectId];
    }
    
    // Otherwise, default to the project's current revision
    return projectRevision;
  };

  // Set current revision for a project
  const setProjectRevision = (projectId: number, revision: string) => {
    setCurrentRevisions(prev => ({ ...prev, [projectId]: revision }));
  };

  // Copy tasks from one revision to another
  const copyTasksToRevision = async (projectId: number, fromRevision: string, toRevision: string) => {
    const tasksToCopy = tasks.filter(t => t.project_id === projectId && t.revision === fromRevision);
    
    for (const task of tasksToCopy) {
      const newTask: TaskCreate = {
        title: task.title,
        description: task.description,
        status: 'in_progress', // Reset to in_progress
        complexity: task.complexity,
        assignee: task.assignee,
        start_date: task.start_date,
        end_date: task.end_date,
        progress: 0, // Reset progress to 0
        dependencies: task.dependencies,
        project_id: task.project_id,
        project_name: task.project_name,
        revision: toRevision
      };
      await onCreateTask(newTask);
    }
  };

  // Delete all tasks for a specific revision
  const deleteRevisionTasks = async (projectId: number, revision: string) => {
    const tasksToDelete = tasks.filter(t => t.project_id === projectId && t.revision === revision);
    
    for (const task of tasksToDelete) {
      await onDeleteTask(task.id);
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

  const getProjectTypeColor = (type: ProjectType): string => {
    const colors: Record<ProjectType, string> = {
      'Budgetary': '#9e9e9e',
      'EPC Bidding': '#ff9800',
      'Awarded': '#4caf50'
    };
    return colors[type];
  };

  const filteredTasks = useMemo(() => {
    return tasks
      .filter(task => filterStatus === 'all' || task.status === filterStatus)
      .filter(task => selectedProjects.size === 0 || selectedProjects.has(task.project_id))
      .filter(task => {
        if (filterType === 'all') return true;
        const project = projects.find(p => p.id === task.project_id);
        return project?.type === filterType;
      })
      .filter(task => filterRevision === 'all' || task.revision === filterRevision)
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
  }, [tasks, filterStatus, selectedProjects, filterType, filterRevision, projects, sortBy]);

  const groupedTasks = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    
    // Helper function to check if project is in current month
    const isInCurrentMonth = (project: Project): boolean => {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      
      // Parse project dates (format: dd-mm-yyyy)
      const parseDate = (dateStr: string): Date => {
        const [day, month, year] = dateStr.split('-').map(Number);
        return new Date(year, month - 1, day);
      };
      
      const startDate = parseDate(project.start_date);
      const endDate = parseDate(project.end_date);
      
      // Check if current month falls within project date range
      const currentMonthStart = new Date(currentYear, currentMonth, 1);
      const currentMonthEnd = new Date(currentYear, currentMonth + 1, 0);
      
      return (startDate <= currentMonthEnd && endDate >= currentMonthStart);
    };
    
    // Get project type priority (lower = higher priority)
    const getTypePriority = (type: ProjectType): number => {
      const priorities = { 'Awarded': 0, 'EPC Bidding': 1, 'Budgetary': 2 };
      return priorities[type];
    };
    
    // Sort projects according to the specified rules
    const sortedProjects = projects
      .filter(project => filterType === 'all' || project.type === filterType)
      .filter(project => selectedProjects.size === 0 || selectedProjects.has(project.id))
      .sort((a, b) => {
        // 1. First sort by project type (Awarded > EPC Bidding > Budgetary)
        const typeDiff = getTypePriority(a.type) - getTypePriority(b.type);
        if (typeDiff !== 0) return typeDiff;
        
        // 2. Then sort by whether project is in current month
        const aInCurrentMonth = isInCurrentMonth(a);
        const bInCurrentMonth = isInCurrentMonth(b);
        if (aInCurrentMonth && !bInCurrentMonth) return -1;
        if (!aInCurrentMonth && bInCurrentMonth) return 1;
        
        // 3. Finally sort by creation order (project ID - lower ID = created earlier)
        return a.id - b.id;
      });
    
    // Initialize groups in sorted order
    sortedProjects.forEach(project => {
      groups[project.name] = [];
    });
    
    // Then, add tasks to their respective project groups (filtered by current revision)
    filteredTasks.forEach(task => {
      const projectKey = task.project_name || 'Unassigned';
      if (!groups[projectKey]) {
        groups[projectKey] = [];
      }
      // Filter by current revision for this project
      const project = projects.find(p => p.name === projectKey);
      if (project) {
        const currentRev = getCurrentRevision(project.id);
        if (task.revision === currentRev) {
          groups[projectKey].push(task);
        }
      } else {
        groups[projectKey].push(task);
      }
    });
    
    return groups;
  }, [filteredTasks, projects, filterType, selectedProjects, currentRevisions]);

  // Helper function to get task number within its project
  const getTaskNumber = (task: Task): number => {
    const projectTasks = tasks.filter(t => t.project_id === task.project_id).sort((a, b) => a.id - b.id);
    return projectTasks.findIndex(t => t.id === task.id) + 1;
  };

  // Filter projects based on search query
  const filteredProjects = useMemo(() => {
    if (!projectSearchQuery.trim()) return projects;
    const query = projectSearchQuery.toLowerCase();
    return projects.filter(project => 
      project.name.toLowerCase().includes(query) ||
      project.type.toLowerCase().includes(query)
    );
  }, [projects, projectSearchQuery]);

  // Get selected project name
  const getSelectedProjectName = () => {
    if (selectedProjects.size === 0) return `All Projects (${projects.length})`;
    if (selectedProjects.size === 1) {
      const projectId = Array.from(selectedProjects)[0];
      const project = projects.find(p => p.id === projectId);
      return project ? project.name : 'Select projects...';
    }
    return `${selectedProjects.size} Projects Selected`;
  };

  // Toggle project selection
  const toggleProjectSelection = (projectId: number) => {
    const newSelected = new Set(selectedProjects);
    if (newSelected.has(projectId)) {
      newSelected.delete(projectId);
    } else {
      newSelected.add(projectId);
    }
    setSelectedProjects(newSelected);
  };

  // Toggle all projects
  const toggleAllProjects = () => {
    if (selectedProjects.size === projects.length) {
      // If all are selected, deselect all
      setSelectedProjects(new Set());
    } else {
      // Select all projects
      setSelectedProjects(new Set(projects.map(p => p.id)));
    }
  };

  // Check if all projects are selected
  const areAllProjectsSelected = () => {
    return selectedProjects.size === projects.length && projects.length > 0;
  };

  // Get selected view name
  const getSelectedViewName = () => {
    return viewMode === 'grouped' ? 'Grouped by Project' : 'Flat List';
  };

  // Get selected type name
  const getSelectedTypeName = () => {
    return filterType === 'all' ? 'All Types' : filterType;
  };

  // Get all unique revisions from tasks
  const getAllRevisions = useMemo(() => {
    const revisions = Array.from(new Set(tasks.map(t => t.revision)));
    return revisions.sort((a, b) => parseRevisionNumber(a) - parseRevisionNumber(b));
  }, [tasks]);

  // Get selected revision name
  const getSelectedRevisionName = () => {
    return filterRevision === 'all' ? 'All Revisions' : filterRevision;
  };

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="flex justify-between items-center gap-8 mb-8 p-4 bg-gray-50 rounded-lg flex-wrap">
        <div className="flex gap-8 flex-wrap">
          <div className="flex items-center gap-2 relative">
            <label className="font-medium text-gray-600">View:</label>
            <div className="relative">
              <button
                onClick={() => setShowViewDropdown(!showViewDropdown)}
                className="min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg text-base cursor-pointer bg-white flex items-center justify-between hover:border-primary transition-colors shadow-sm"
              >
                <span className="truncate text-left flex-1">{getSelectedViewName()}</span>
                <span className="ml-2 text-gray-500">▼</span>
              </button>
              
              {showViewDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowViewDropdown(false)}></div>
                  <div className="absolute left-0 mt-2 w-[240px] bg-white rounded-lg shadow-xl border border-gray-200 z-20 overflow-hidden">
                    <div className="overflow-y-auto">
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          viewMode === 'grouped' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setViewMode('grouped');
                          setShowViewDropdown(false);
                        }}
                      >
                        Grouped by Project
                      </button>
                      
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          viewMode === 'flat' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setViewMode('flat');
                          setShowViewDropdown(false);
                        }}
                      >
                        Flat List
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <label className="font-medium text-gray-600">Filter by Project:</label>
            <div className="relative">
              <button
                onClick={() => setShowProjectDropdown(!showProjectDropdown)}
                className="min-w-[280px] px-4 py-2 border border-gray-300 rounded-lg text-base cursor-pointer bg-white flex items-center justify-between hover:border-primary transition-colors shadow-sm"
              >
                <span className="truncate text-left flex-1">{getSelectedProjectName()}</span>
                <span className="ml-2 text-gray-500">▼</span>
              </button>
              
              {showProjectDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => {
                    setShowProjectDropdown(false);
                    setProjectSearchQuery('');
                  }}></div>
                  <div className="absolute left-0 mt-2 w-[320px] bg-white rounded-lg shadow-xl border border-gray-200 z-20 max-h-[450px] overflow-hidden flex flex-col">
                    <div className="p-3 border-b border-gray-200 bg-white">
                      <input
                        type="text"
                        placeholder="Search projects..."
                        value={projectSearchQuery}
                        onChange={(e) => setProjectSearchQuery(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                    <div className="overflow-y-auto max-h-[320px] flex-1">
                      <div className="border-b border-gray-200 bg-gray-50">
                        <button
                          className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors flex items-center gap-3 ${
                            areAllProjectsSelected() || selectedProjects.size === 0 ? 'bg-indigo-50 font-semibold' : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAllProjects();
                          }}
                        >
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            areAllProjectsSelected() || selectedProjects.size === 0 ? 'bg-primary border-primary' : 'border-gray-400'
                          }`}>
                            {(areAllProjectsSelected() || selectedProjects.size === 0) && (
                              <svg className="w-3 h-3 text-white" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24" stroke="currentColor">
                                <path d="M5 13l4 4L19 7"></path>
                              </svg>
                            )}
                          </div>
                          <span className="flex-1 text-gray-800">All Projects</span>
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">{projects.length}</span>
                        </button>
                        {selectedProjects.size > 0 && (
                          <button
                            className="w-full text-left px-4 py-2 hover:bg-red-50 transition-colors flex items-center gap-3 text-red-600 font-medium text-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedProjects(new Set());
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
                              <path d="M6 18L18 6M6 6l12 12"></path>
                            </svg>
                            <span className="flex-1">Clear All</span>
                          </button>
                        )}
                      </div>
                      
                      {filteredProjects.length === 0 ? (
                        <div className="px-4 py-8 text-center text-gray-400">
                          <p className="text-sm">No projects found</p>
                          <p className="text-xs mt-1">Try a different search term</p>
                        </div>
                      ) : (
                        filteredProjects.map(project => (
                          <button
                            key={project.id}
                            className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors flex items-center gap-3 ${
                              selectedProjects.has(project.id) ? 'bg-indigo-50 font-semibold' : ''
                            }`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleProjectSelection(project.id);
                            }}
                          >
                            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 ${
                              selectedProjects.has(project.id) ? 'bg-primary border-primary' : 'border-gray-400'
                            }`}>
                              {selectedProjects.has(project.id) && (
                                <svg className="w-3 h-3 text-white" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24" stroke="currentColor">
                                  <path d="M5 13l4 4L19 7"></path>
                                </svg>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-gray-800 truncate">{project.name}</div>
                              <div className="flex items-center gap-2 mt-1">
                                <span 
                                  className="text-xs px-2 py-0.5 rounded text-white font-semibold" 
                                  style={{ backgroundColor: getProjectTypeColor(project.type) }}
                                >
                                  {project.type}
                                </span>
                                <span className="text-xs text-gray-500">
                                  {project.tasks.length} task{project.tasks.length !== 1 ? 's' : ''}
                                </span>
                              </div>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <label className="font-medium text-gray-600">Filter by Type:</label>
            <div className="relative">
              <button
                onClick={() => setShowTypeDropdown(!showTypeDropdown)}
                className="min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg text-base cursor-pointer bg-white flex items-center justify-between hover:border-primary transition-colors shadow-sm"
              >
                <span className="truncate text-left flex-1">{getSelectedTypeName()}</span>
                <span className="ml-2 text-gray-500">▼</span>
              </button>
              
              {showTypeDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowTypeDropdown(false)}></div>
                  <div className="absolute left-0 mt-2 w-[240px] bg-white rounded-lg shadow-xl border border-gray-200 z-20 overflow-hidden">
                    <div className="overflow-y-auto">
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          filterType === 'all' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setFilterType('all');
                          setShowTypeDropdown(false);
                        }}
                      >
                        All Types
                      </button>
                      
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          filterType === 'Awarded' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setFilterType('Awarded');
                          setShowTypeDropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span>Awarded</span>
                          <span 
                            className="text-xs px-2 py-0.5 rounded text-white font-semibold" 
                            style={{ backgroundColor: getProjectTypeColor('Awarded') }}
                          >
                            ●
                          </span>
                        </div>
                      </button>
                      
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          filterType === 'EPC Bidding' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setFilterType('EPC Bidding');
                          setShowTypeDropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span>EPC Bidding</span>
                          <span 
                            className="text-xs px-2 py-0.5 rounded text-white font-semibold" 
                            style={{ backgroundColor: getProjectTypeColor('EPC Bidding') }}
                          >
                            ●
                          </span>
                        </div>
                      </button>
                      
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          filterType === 'Budgetary' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setFilterType('Budgetary');
                          setShowTypeDropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span>Budgetary</span>
                          <span 
                            className="text-xs px-2 py-0.5 rounded text-white font-semibold" 
                            style={{ backgroundColor: getProjectTypeColor('Budgetary') }}
                          >
                            ●
                          </span>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 relative">
            <label className="font-medium text-gray-600">Filter by Rev:</label>
            <div className="relative">
              <button
                onClick={() => setShowRevisionDropdown(!showRevisionDropdown)}
                className="min-w-[200px] px-4 py-2 border border-gray-300 rounded-lg text-base cursor-pointer bg-white flex items-center justify-between hover:border-primary transition-colors shadow-sm"
              >
                <span className="truncate text-left flex-1">{getSelectedRevisionName()}</span>
                <span className="ml-2 text-gray-500">▼</span>
              </button>
              
              {showRevisionDropdown && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowRevisionDropdown(false)}></div>
                  <div className="absolute left-0 mt-2 w-[240px] bg-white rounded-lg shadow-xl border border-gray-200 z-20 overflow-hidden">
                    <div className="overflow-y-auto max-h-[320px]">
                      <button
                        className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                          filterRevision === 'all' ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                        }`}
                        onClick={() => {
                          setFilterRevision('all');
                          setShowRevisionDropdown(false);
                        }}
                      >
                        All Revisions
                      </button>
                      
                      {getAllRevisions.map(revision => {
                        // Count unique projects that have this revision
                        const projectsWithRevision = new Set(
                          tasks.filter(t => t.revision === revision).map(t => t.project_id)
                        ).size;
                        
                        return (
                          <button
                            key={revision}
                            className={`w-full text-left px-4 py-3 hover:bg-indigo-50 transition-colors ${
                              filterRevision === revision ? 'bg-indigo-100 font-semibold text-primary' : 'text-gray-800'
                            }`}
                            onClick={() => {
                              setFilterRevision(revision);
                              setShowRevisionDropdown(false);
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <span>{revision}</span>
                              <span className="text-xs px-2 py-0.5 rounded text-white font-semibold bg-purple-600">
                                {projectsWithRevision}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button 
            className="bg-gradient-primary text-white px-6 py-3 rounded-lg font-semibold shadow-md flex items-center gap-2 hover:opacity-90 transition-opacity" 
            onClick={() => setShowCreateProjectForm(true)}
          >
            + 📁 New Project
          </button>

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
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Project Type: *</label>
              <select value={newProject.type} onChange={(e) => setNewProject({ ...newProject, type: e.target.value as ProjectType })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="Budgetary">Budgetary</option>
                <option value="EPC Bidding">EPC Bidding</option>
                <option value="Awarded">Awarded</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Project Status: *</label>
              <select value={newProject.status} onChange={(e) => setNewProject({ ...newProject, status: e.target.value as ProjectStatus })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="On-going">On-going</option>
                <option value="Done">Done</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Revision Number: *</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={newProject.revision} 
                  onChange={(e) => setNewProject({ ...newProject, revision: e.target.value })} 
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                  required 
                  autoComplete="off" 
                  className="w-full px-3 py-3 pr-10 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary font-semibold" 
                />
                <div className="absolute right-0 top-0 bottom-0 flex flex-col border-l border-gray-300">
                  <button
                    type="button"
                    onClick={() => setNewProject({ ...newProject, revision: incrementRevision(newProject.revision) })}
                    className="flex-1 px-3 hover:bg-gray-100 transition-colors flex items-center justify-center border-b border-gray-300 rounded-tr-md"
                    title="Increase revision"
                  >
                    <span className="text-gray-600">▲</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewProject({ ...newProject, revision: decrementRevision(newProject.revision) })}
                    disabled={parseRevisionNumber(newProject.revision) === 0}
                    className="flex-1 px-3 hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center rounded-br-md"
                    title="Decrease revision"
                  >
                    <span className="text-gray-600">▼</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: * <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newProject.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewProject({ ...newProject, start_date: val }))} 
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, newProject.start_date, (val) => setNewProject({ ...newProject, start_date: val }));
                }} 
                maxLength={10}
                autoComplete="off" 
                required
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: * <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={newProject.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setNewProject({ ...newProject, end_date: val }))} 
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, newProject.end_date, (val) => setNewProject({ ...newProject, end_date: val }));
                }} 
                maxLength={10}
                autoComplete="off" 
                required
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
        <Modal onClose={() => {
          setShowCreateForm(false);
          setIsProjectLocked(false);
        }}>
          <form onSubmit={(e) => { e.preventDefault(); handleCreateTask(); }}>
          <h3 className="mb-6 text-gray-800 text-2xl font-bold">Create New Task</h3>
          <div className="mb-6">
            <label className="block mb-2 text-gray-600 font-medium">Project: * {!isProjectLocked && <span className="text-xs text-gray-500">({projects.length} projects available)</span>}</label>
            {isProjectLocked ? (
              <div className="w-full px-3 py-3 border border-gray-300 rounded-md text-base bg-gray-100 text-gray-700 font-semibold flex items-center gap-2">
                📁 {projects.find(p => p.id === newTask.project_id)?.name || 'Unknown Project'}
              </div>
            ) : (
              <select 
                value={newTask.project_id || ''} 
                onChange={(e) => {
                  const projectId = e.target.value ? parseInt(e.target.value) : undefined;
                  const selectedProject = projects.find(p => p.id === projectId);
                  setNewTask({ 
                    ...newTask, 
                    project_id: projectId,
                    start_date: selectedProject ? formatDateForInput(selectedProject.start_date) : newTask.start_date
                  });
                }} 
                required 
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary"
              >
                <option value="">Select a project...</option>
                {projects.map(project => (
                  <option key={project.id} value={project.id}>{project.name}</option>
                ))}
              </select>
            )}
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
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, newTask.start_date, (val) => setNewTask({ ...newTask, start_date: val }));
                }} 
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
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, newTask.end_date, (val) => setNewTask({ ...newTask, end_date: val }));
                }} 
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
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, editingTask.start_date, (val) => setEditingTask({ ...editingTask, start_date: val }));
                }} 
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
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, editingTask.end_date, (val) => setEditingTask({ ...editingTask, end_date: val }));
                }} 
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

      {showDeleteRevisionModal && deletingProjectId && (
        <Modal onClose={() => {
          setShowDeleteRevisionModal(false);
          setDeletingProjectId(null);
        }}>
          <div>
            <h3 className="mb-6 text-gray-800 text-2xl font-bold">Delete Revision</h3>
            <p className="mb-4 text-gray-600">Select a revision to delete. All tasks in that revision will be permanently removed.</p>
            
            <div className="space-y-2 mb-6 max-h-[400px] overflow-y-auto">
              {(() => {
                const project = projects.find(p => p.id === deletingProjectId);
                if (!project) return null;
                
                const revisions = getProjectRevisions(deletingProjectId);
                const tasksPerRevision: Record<string, number> = {};
                
                // Count tasks per revision
                tasks.filter(t => t.project_id === deletingProjectId).forEach(task => {
                  tasksPerRevision[task.revision] = (tasksPerRevision[task.revision] || 0) + 1;
                });
                
                return revisions.map(rev => {
                  const taskCount = tasksPerRevision[rev] || 0;
                  const isCurrentProjectRevision = rev === project.revision;
                  
                  return (
                    <div 
                      key={rev}
                      className={`flex items-center justify-between p-4 border rounded-lg ${
                        isCurrentProjectRevision 
                          ? 'border-purple-500 bg-purple-50' 
                          : 'border-gray-300 hover:border-red-500 hover:bg-red-50'
                      } transition-colors`}
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg text-gray-800">{rev}</span>
                          {isCurrentProjectRevision && (
                            <span className="text-xs px-2 py-0.5 bg-purple-500 text-white rounded-full font-semibold">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {taskCount} task{taskCount !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (revisions.length === 1) {
                            alert('Cannot delete the only revision. Project must have at least one revision.');
                            return;
                          }
                          
                          if (!window.confirm(
                            `Are you sure you want to delete ${rev}?\n\nThis will permanently remove ${taskCount} task${taskCount !== 1 ? 's' : ''}.${
                              isCurrentProjectRevision ? '\n\nNote: This is the current project revision. After deletion, the project revision will be updated to the most recent remaining revision.' : ''
                            }`
                          )) {
                            return;
                          }
                          
                          try {
                            // Delete all tasks in this revision
                            await deleteRevisionTasks(deletingProjectId, rev);
                            
                            // If we're deleting the current project revision, update project to use another revision
                            if (isCurrentProjectRevision) {
                              const remainingRevisions = revisions.filter(r => r !== rev);
                              const newProjectRevision = remainingRevisions[remainingRevisions.length - 1];
                              
                              const projectData: ProjectCreate = {
                                name: project.name,
                                description: project.description,
                                type: project.type,
                                status: project.status,
                                revision: newProjectRevision,
                                start_date: project.start_date,
                                end_date: project.end_date
                              };
                              await onUpdateProject(project.id, projectData);
                              setProjectRevision(project.id, newProjectRevision);
                            }
                            
                            alert(`${rev} deleted successfully!`);
                            setShowDeleteRevisionModal(false);
                            setDeletingProjectId(null);
                          } catch (error) {
                            console.error('Error deleting revision:', error);
                            alert('Error deleting revision. Please try again.');
                          }
                        }}
                        disabled={revisions.length === 1}
                        className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${
                          revisions.length === 1
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-red-500 text-white hover:bg-red-600'
                        }`}
                      >
                        {revisions.length === 1 ? 'Cannot Delete' : '🗑️ Delete'}
                      </button>
                    </div>
                  );
                });
              })()}
            </div>
            
            <div className="flex gap-4 justify-end">
              <button 
                type="button"
                className="bg-gray-100 text-gray-800 border border-gray-300 px-6 py-3 rounded-lg text-base cursor-pointer font-semibold" 
                onClick={() => {
                  setShowDeleteRevisionModal(false);
                  setDeletingProjectId(null);
                }}
              >
                Close
              </button>
            </div>
          </div>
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
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Project Type: *</label>
              <select value={editingProject.type} onChange={(e) => setEditingProject({ ...editingProject, type: e.target.value as ProjectType })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="Budgetary">Budgetary</option>
                <option value="EPC Bidding">EPC Bidding</option>
                <option value="Awarded">Awarded</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Project Status: *</label>
              <select value={editingProject.status} onChange={(e) => setEditingProject({ ...editingProject, status: e.target.value as ProjectStatus })} required className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary">
                <option value="On-going">On-going</option>
                <option value="Done">Done</option>
              </select>
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Revision Number: *</label>
              <div className="relative">
                <input 
                  type="text" 
                  value={editingProject.revision} 
                  onChange={(e) => setEditingProject({ ...editingProject, revision: e.target.value })} 
                  onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} 
                  required 
                  autoComplete="off" 
                  className="w-full px-3 py-3 pr-10 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary font-semibold" 
                />
                <div className="absolute right-0 top-0 bottom-0 flex flex-col border-l border-gray-300">
                  <button
                    type="button"
                    onClick={() => setEditingProject({ ...editingProject, revision: incrementRevision(editingProject.revision) })}
                    className="flex-1 px-3 hover:bg-gray-100 transition-colors flex items-center justify-center border-b border-gray-300 rounded-tr-md"
                    title="Increase revision"
                  >
                    <span className="text-gray-600">▲</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingProject({ ...editingProject, revision: decrementRevision(editingProject.revision) })}
                    disabled={parseRevisionNumber(editingProject.revision) === 0}
                    className="flex-1 px-3 hover:bg-gray-100 transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center rounded-br-md"
                    title="Decrease revision"
                  >
                    <span className="text-gray-600">▼</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block mb-2 text-gray-600 font-medium">Start Date: * <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingProject.start_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingProject({ ...editingProject, start_date: val }))} 
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, editingProject.start_date, (val) => setEditingProject({ ...editingProject, start_date: val }));
                }} 
                maxLength={10}
                autoComplete="off" 
                required
                className="w-full px-3 py-3 border border-gray-300 rounded-md text-base transition-colors focus:outline-none focus:border-primary date-input" 
              />
            </div>
            <div>
              <label className="block mb-2 text-gray-600 font-medium">End Date: * <span className="text-xs text-gray-400 font-normal italic ml-2">dd/mm/yyyy</span></label>
              <input 
                type="text" 
                placeholder="dd/mm/yyyy" 
                value={editingProject.end_date} 
                onChange={(e) => handleDateInput(e, (val) => setEditingProject({ ...editingProject, end_date: val }))} 
                onClick={handleDateClick}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') e.preventDefault();
                  else handleDateKeyDown(e, editingProject.end_date, (val) => setEditingProject({ ...editingProject, end_date: val }));
                }} 
                maxLength={10}
                autoComplete="off" 
                required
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
            <div key={projectName} id={`project-${projectName}`} className="mb-8 border border-gray-300 rounded-xl overflow-hidden bg-white" style={{ transition: 'box-shadow 0.3s ease' }}>
              <div className="bg-gradient-primary px-6 py-4 text-white grid grid-cols-[1.5fr_auto_0.5fr] gap-6 items-start">
                <div>
                  <h3 className="m-0 text-xl flex items-center gap-3 flex-wrap">
                    📁 {projectName}
                    {project && (
                      <>
                        <span className="text-base font-semibold text-white px-3 py-1 rounded-xl ml-8" style={{ backgroundColor: getProjectTypeColor(project.type) }}>{project.type}</span>
                        <span className="text-base font-semibold text-white px-3 py-1 rounded-xl bg-blue-600">{project.status}</span>
                        <span className="text-base font-semibold text-white px-3 py-1 rounded-xl bg-purple-600">{project.revision}</span>
                      </>
                    )}
                    <span className="text-base font-normal opacity-90 bg-white/20 px-3 py-1 rounded-xl min-w-[90px] text-center">{projectTasks.length} tasks</span>
                  </h3>
                  {project && project.start_date && project.end_date && (
                    <>
                      <div className="text-base font-normal opacity-90 mt-1 flex items-center gap-4 flex-wrap">
                        <button 
                          onClick={toggleCollapse}
                          className="text-white hover:bg-white/20 transition-all bg-white/10 w-8 h-8 rounded-lg flex items-center justify-center"
                          title={isCollapsed ? "Expand tasks" : "Collapse tasks"}
                        >
                          <span className={`block transition-transform duration-200 text-sm ${isCollapsed ? '-rotate-90' : ''}`}>▼</span>
                        </button>
                        <span>{project.start_date} → {project.end_date} <span className="font-bold ml-4">(Total days: {calculateTotalDays(project.start_date, project.end_date)} days)</span></span>
                      </div>
                      {/* Revision Tabs */}
                      {project && (
                        <div className="mt-3 flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold opacity-90">Viewing Revision:</span>
                          <div className="flex items-center gap-1 bg-white/10 rounded-lg p-1">
                            {(() => {
                              const revisions = getProjectRevisions(project.id);
                              const currentRev = getCurrentRevision(project.id);
                              const tasksPerRevision: Record<string, number> = {};
                              
                              // Count tasks per revision
                              tasks.filter(t => t.project_id === project.id).forEach(task => {
                                tasksPerRevision[task.revision] = (tasksPerRevision[task.revision] || 0) + 1;
                              });
                              
                              return revisions.map(rev => {
                                const taskCount = tasksPerRevision[rev] || 0;
                                return (
                                  <button
                                    key={rev}
                                    onClick={() => setProjectRevision(project.id, rev)}
                                    className={`px-3 py-1 rounded-md text-sm font-semibold transition-all ${
                                      currentRev === rev
                                        ? 'bg-white text-primary'
                                        : 'text-white hover:bg-white/20'
                                    }`}
                                    title={`${rev}: ${taskCount} task${taskCount !== 1 ? 's' : ''}`}
                                  >
                                    {rev}
                                  </button>
                                );
                              });
                            })()}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
                <div className="p-3 bg-white/10 rounded-md w-[378px]">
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
                <div className="flex flex-col justify-end gap-3">
                  {project && projectName !== 'Unassigned' && (
                    <>
                      <button 
                        className="bg-green-500 text-white px-1 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap w-full"
                        style={{ transform: 'scaleX(0.9)' }}
                        onClick={() => {
                          setNewTask({ 
                            ...newTask, 
                            project_id: project.id,
                            start_date: formatDateForInput(project.start_date),
                            revision: getCurrentRevision(project.id)
                          });
                          setIsProjectLocked(true);
                          setShowCreateForm(true);
                        }}
                        title="Add New Task"
                      >
                        📝 Add New Task
                      </button>
                      <div className="flex gap-1 w-full" style={{ transform: 'scaleX(0.9)' }}>
                        <button 
                          className="bg-purple-600 text-white px-1 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap flex-1"
                          onClick={async () => {
                            const currentRevision = project.revision;
                            const newRevision = incrementRevision(currentRevision);
                            
                            // Find the last revision that has tasks
                            const allRevisions = getProjectRevisions(project.id);
                            let sourceRevision = currentRevision;
                            
                            // Count tasks per revision
                            const tasksPerRevision: Record<string, number> = {};
                            tasks.filter(t => t.project_id === project.id).forEach(task => {
                              tasksPerRevision[task.revision] = (tasksPerRevision[task.revision] || 0) + 1;
                            });
                            
                            // Find the most recent revision with tasks (going backwards from current)
                            for (let i = allRevisions.length - 1; i >= 0; i--) {
                              if (tasksPerRevision[allRevisions[i]] > 0) {
                                sourceRevision = allRevisions[i];
                                break;
                              }
                            }
                            
                            const taskCount = tasksPerRevision[sourceRevision] || 0;
                            
                            if (!window.confirm(
                              `Create ${newRevision} for this project?\n\n${taskCount > 0 ? `All ${taskCount} task(s) from ${sourceRevision} will be automatically copied to ${newRevision}.` : 'No tasks found to copy.'}\n(Tasks will be reset to 0% progress and "In Progress" status)`
                            )) {
                              return;
                            }
                            
                            try {
                              // Automatically copy all tasks from the source revision to new revision
                              if (taskCount > 0) {
                                await copyTasksToRevision(project.id, sourceRevision, newRevision);
                              }
                              
                              // Update project revision
                              const projectData: ProjectCreate = {
                                name: project.name,
                                description: project.description,
                                type: project.type,
                                status: project.status,
                                revision: newRevision,
                                start_date: project.start_date,
                                end_date: project.end_date
                              };
                              await onUpdateProject(project.id, projectData);
                              
                              // Switch to the new revision
                              setProjectRevision(project.id, newRevision);
                              
                              alert(`${newRevision} created successfully!${taskCount > 0 ? `\n\nAll ${taskCount} task(s) from ${sourceRevision} have been copied with progress reset to 0% and status set to "In Progress".` : '\n\nNo tasks to copy.'}`);
                            } catch (error) {
                              console.error('Error creating revision:', error);
                              alert('Error creating revision. Please try again.');
                            }
                          }}
                          title="Add New Revision"
                        >
                          📑 Add Rev
                        </button>
                        <button 
                          className="bg-red-600 text-white px-1 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap flex-1"
                          onClick={() => {
                            setDeletingProjectId(project.id);
                            setShowDeleteRevisionModal(true);
                          }}
                          title="Delete Revision"
                        >
                          🗑️ Delete Rev
                        </button>
                      </div>
                      <button 
                        className="bg-blue-500 text-white px-1 py-2 rounded-md text-sm cursor-pointer font-semibold whitespace-nowrap w-full"
                        style={{ transform: 'scaleX(0.9)' }}
                        onClick={() => handleEditProject(project)}
                        title="Edit Project"
                      >
                        ✏️ Edit Project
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
                            <p className="text-sm">Click "📝 Create New Task" button above to add tasks</p>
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
