import { useState, useMemo, useEffect } from 'react';
import { Task, TaskStatus, TaskComplexity, TaskUpdate, Project, ProjectType } from '../types';

interface KanbanBoardProps {
  tasks: Task[];
  projects: Project[];
  onUpdateTask: (taskId: number, updates: TaskUpdate) => Promise<void>;
}

interface Column {
  id: TaskStatus;
  title: string;
  color: string;
}

const KanbanBoard = ({ tasks, projects, onUpdateTask }: KanbanBoardProps) => {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  
  // Load collapsed projects from localStorage
  const [collapsedProjects, setCollapsedProjects] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem('kanbanCollapsedProjects');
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
      localStorage.setItem('kanbanCollapsedProjects', JSON.stringify(Array.from(collapsedProjects)));
    } catch (error) {
      console.error('Error saving collapsed projects:', error);
    }
  }, [collapsedProjects]);

  const columns: Column[] = [
    { id: 'in_progress', title: 'IN PROGRESS', color: '#2196f3' },
    { id: 'done', title: 'DONE', color: '#4caf50' }
  ];

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, task: Task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, newStatus: TaskStatus) => {
    e.preventDefault();
    if (draggedTask && draggedTask.status !== newStatus) {
      onUpdateTask(draggedTask.id, { status: newStatus, progress: newStatus === 'done' ? 100 : draggedTask.progress });
    }
    setDraggedTask(null);
  };

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
  };

  const getProjectTypeColor = (type: ProjectType): string => {
    const colors: Record<ProjectType, string> = {
      'Budgetary': '#9e9e9e',
      'EPC Bidding': '#ff9800',
      'Awarded': '#4caf50'
    };
    return colors[type];
  };

  const getComplexityIcon = (complexity: TaskComplexity): string => {
    const icons: Record<TaskComplexity, string> = {
      high: '🔴',
      medium: '🟡',
      low: '🟢'
    };
    return icons[complexity];
  };

  // Group tasks by project
  const tasksByProject = useMemo(() => {
    const grouped: Record<number, Task[]> = {};
    
    projects.forEach(project => {
      grouped[project.id] = tasks.filter(task => task.project_id === project.id);
    });
    
    return grouped;
  }, [tasks, projects]);

  // Get tasks by status for a specific project
  const getProjectTasksByStatus = (projectId: number, status: TaskStatus): Task[] => {
    return tasksByProject[projectId]?.filter(task => task.status === status) || [];
  };

  // Toggle collapse state for a project
  const toggleCollapse = (projectId: number) => {
    const newCollapsed = new Set(collapsedProjects);
    if (newCollapsed.has(projectId)) {
      newCollapsed.delete(projectId);
    } else {
      newCollapsed.add(projectId);
    }
    setCollapsedProjects(newCollapsed);
  };

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="grid grid-cols-3 gap-6">
        {projects.filter(project => project.status === 'On-going').map(project => {
          const projectTasks = tasksByProject[project.id] || [];
          const isCollapsed = collapsedProjects.has(project.id);
          
          if (projectTasks.length === 0) return null;
          
          return (
            <div key={project.id} className="border border-gray-300 rounded-xl overflow-hidden bg-white shadow-md">
              {/* Project Header */}
              <div className="bg-gradient-primary px-4 py-3 text-white">
                <div className="flex items-center gap-2 mb-2">
                  <button 
                    onClick={() => toggleCollapse(project.id)}
                    className="text-white hover:bg-white/20 transition-all bg-white/10 w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                    title={isCollapsed ? "Expand tasks" : "Collapse tasks"}
                  >
                    <span className={`block transition-transform duration-200 text-xs ${isCollapsed ? '-rotate-90' : ''}`}>▼</span>
                  </button>
                  <h3 className="m-0 text-base font-bold truncate flex-1" title={project.name}>
                    📁 {project.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span 
                    className="text-xs font-semibold text-white px-2 py-1 rounded" 
                    style={{ backgroundColor: getProjectTypeColor(project.type) }}
                  >
                    {project.type}
                  </span>
                  <span className="text-xs font-semibold text-white px-2 py-1 rounded bg-blue-600">
                    {project.status}
                  </span>
                  <span className="text-xs font-semibold text-white px-2 py-1 rounded bg-purple-600">
                    {project.revision}
                  </span>
                  <span className="text-xs font-normal opacity-90 bg-white/20 px-2 py-1 rounded">
                    {projectTasks.length} task{projectTasks.length !== 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              {/* Kanban Columns for this project */}
              {!isCollapsed && (
              <div className="p-3 bg-gray-50">
                <div className="grid grid-cols-2 gap-3">
                  {columns.map(column => {
                    const statusTasks = getProjectTasksByStatus(project.id, column.id);
                    
                    return (
                      <div key={`${project.id}-${column.id}`} className="flex flex-col">
                        <div 
                          className="px-3 py-2 bg-white border-t-4 rounded-t-lg flex justify-between items-center shadow-sm mb-2" 
                          style={{ borderTopColor: column.color }}
                        >
                          <h4 className="text-gray-800 text-xs uppercase tracking-wider m-0 font-bold">
                            {column.title}
                          </h4>
                          <span 
                            className="text-white px-2 py-0.5 rounded text-xs font-semibold"
                            style={{ backgroundColor: column.color }}
                          >
                            {statusTasks.length}
                          </span>
                        </div>
                        
                        <div
                          className="bg-white rounded-lg p-2 min-h-[400px] flex flex-col gap-2"
                          onDragOver={handleDragOver}
                          onDrop={(e) => handleDrop(e, column.id)}
                        >
                          {statusTasks.map(task => (
                            <div
                              key={task.id}
                              className="bg-white rounded-md p-2 shadow-sm cursor-move transition-all hover:-translate-y-0.5 hover:shadow-md border border-gray-200 active:opacity-80 active:cursor-grabbing"
                              draggable
                              onDragStart={(e) => handleDragStart(e, task)}
                            >
                              <div className="flex justify-between items-start gap-2 mb-1">
                                <h5 className="text-gray-800 text-sm m-0 leading-tight font-semibold flex-1 line-clamp-1">
                                  {task.title}
                                </h5>
                                <div className="flex flex-col items-end gap-0.5 text-xs text-gray-600 flex-shrink-0">
                                  <div className="flex items-center gap-1">
                                    <span className="font-bold text-gray-500">Start:</span>
                                    <span>{task.start_date}</span>
                                  </div>
                                </div>
                              </div>
                              
                              <div className="flex justify-between items-start mb-1.5">
                                <span
                                  className="px-1.5 py-0.5 rounded text-xs flex-shrink-0"
                                  style={{ backgroundColor: getComplexityColor(task.complexity) }}
                                  title={`Complexity: ${task.complexity}`}
                                >
                                  {getComplexityIcon(task.complexity)}
                                </span>
                                <div className="text-xs text-gray-600 text-right">
                                  <div className="flex items-center gap-1">
                                    <span className="font-bold text-gray-500">End:</span>
                                    <span>{task.end_date}</span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-col gap-1.5 pt-1.5 border-t border-gray-200">
                                <div className="flex items-center gap-1.5">
                                  <span className="w-5 h-5 rounded-full bg-gradient-primary text-white flex items-center justify-center text-[10px] font-semibold">
                                    {task.assignee.split(' ').map(n => n[0]).join('')}
                                  </span>
                                  <span className="text-xs text-gray-700 font-medium truncate">
                                    {task.assignee}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                      className="h-full transition-all rounded"
                                      style={{
                                        width: `${task.progress}%`,
                                        backgroundColor: column.color
                                      }}
                                    ></div>
                                  </div>
                                  <div className="text-[10px] text-gray-700 font-bold min-w-[30px] text-right">
                                    {task.progress}%
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}

                          {statusTasks.length === 0 && (
                            <div className="flex-1 flex flex-col justify-center items-center p-4 text-gray-400 text-center border-2 border-dashed border-gray-300 rounded-lg">
                              <p className="m-0 text-xs font-medium">No tasks</p>
                              <p className="m-0 text-[10px] mt-1 opacity-70">Drag here</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              )}
            </div>
          );
        })}
      </div>

      {projects.every(project => (tasksByProject[project.id] || []).length === 0) && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg font-medium">No tasks available</p>
          <p className="text-sm mt-2">Create tasks in the Tasks section to see them here</p>
        </div>
      )}
    </div>
  );
};

export default KanbanBoard;
