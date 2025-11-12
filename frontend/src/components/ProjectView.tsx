import { useMemo } from 'react';
import './ProjectView.css';
import { Project, Task, TaskStatus, TaskComplexity, ProjectType } from '../types';

interface ProjectViewProps {
  projects: Project[];
}

const ProjectView = ({ projects }: ProjectViewProps) => {
  const getProjectTypeColor = (type: ProjectType): string => {
    const colors: Record<ProjectType, string> = {
      'Budgetary': '#9e9e9e',
      'EPC Bidding': '#ff9800',
      'Awarded': '#4caf50'
    };
    return colors[type];
  };
  const getStatusColor = (status: TaskStatus): string => {
    const colors: Record<TaskStatus, string> = {
      in_progress: '#2196f3',
      done: '#4caf50'
    };
    return colors[status];
  };

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
  };

  const getStatusLabel = (status: TaskStatus): string => {
    const labels: Record<TaskStatus, string> = {
      in_progress: 'In Progress',
      done: 'Done'
    };
    return labels[status];
  };

  const calculateProjectStats = (tasks: Task[]) => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const avgProgress = total > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / total) : 0;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    return { total, completed, inProgress, avgProgress, completionRate };
  };

  const calculateDaysBetween = (startDate: string, endDate: string): number => {
    // Parse dd-mm-yyyy format
    const parseDate = (dateStr: string): Date => {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1; // months are 0-indexed
        const year = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }
      return new Date(dateStr); // fallback for other formats
    };

    const start = parseDate(startDate);
    const end = parseDate(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end day
    return diffDays;
  };

  return (
    <div className="project-view">
      {projects.length === 0 ? (
        <div className="empty-state">
          <p>No projects available</p>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(project => {
            const stats = calculateProjectStats(project.tasks);
            
            return (
              <div key={project.id} className="project-card">
                <div className="project-card-header">
                  <div className="project-title-section">
                    <h3 className="project-name">{project.name}</h3>
                    <div className="project-dates-row">
                      <p className="project-dates">
                        <span>{project.start_date}</span>
                        <span className="date-arrow">→</span>
                        <span>{project.end_date}</span>
                      </p>
                      <p className="project-total-days">
                        (Total days: {calculateDaysBetween(project.start_date, project.end_date)} days)
                      </p>
                    </div>
                  </div>
                  <div 
                    className="project-type-badge"
                    style={{ backgroundColor: getProjectTypeColor(project.type) }}
                  >
                    {project.type}
                  </div>
                </div>

                <div className="project-progress-section">
                  <div className="progress-header">
                    <span className="progress-label">Overall Progress</span>
                    <span className="progress-percentage">{stats.completionRate}%</span>
                  </div>
                  <div className="progress-bar-container">
                    <div 
                      className="progress-bar-fill" 
                      style={{ 
                        width: `${stats.completionRate}%`,
                        backgroundColor: stats.completionRate === 100 ? '#4caf50' : '#667eea'
                      }}
                    ></div>
                  </div>
                  <div className="progress-details">
                    <span className="detail-item">
                      <span className="detail-dot" style={{ backgroundColor: '#4caf50' }}></span>
                      {stats.completed} Completed
                    </span>
                    <span className="detail-item">
                      <span className="detail-dot" style={{ backgroundColor: '#2196f3' }}></span>
                      {stats.inProgress} In Progress
                    </span>
                  </div>
                </div>

                <div className="project-tasks-section">
                  <h4 className="tasks-header">Tasks ({project.tasks.length})</h4>
                  <div className="tasks-list">
                    {project.tasks.map(task => (
                      <div key={task.id} className="task-item">
                        <div className="task-status-indicator" style={{ backgroundColor: getStatusColor(task.status) }}></div>
                        <div className="task-content">
                          <div className="task-header-row">
                            <span className="task-title">{task.title}</span>
                            <span 
                              className="task-complexity-badge" 
                              style={{ backgroundColor: getComplexityColor(task.complexity) }}
                            >
                              {task.complexity}
                            </span>
                          </div>
                          <div className="task-meta-row">
                            <span className="task-assignee">👤 {task.assignee}</span>
                          </div>
                          <div className="task-status-progress">
                            <span 
                              className="task-status-badge" 
                              style={{ backgroundColor: getStatusColor(task.status) }}
                            >
                              {getStatusLabel(task.status)}
                            </span>
                            <span className="task-progress">{task.progress}%</span>
                            <strong className="task-duration">({calculateDaysBetween(task.start_date, task.end_date)} days)</strong>
                          </div>
                          <div className="task-dates">
                            <div className="task-date-row">
                              <span className="task-date-label">Start:</span>
                              <span className="task-date-value">{task.start_date}</span>
                            </div>
                            <div className="task-date-row">
                              <span className="task-date-label">End:</span>
                              <span className="task-date-value">{task.end_date}</span>
                            </div>
                          </div>
                          {task.description && (
                            <p className="task-description">{task.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ProjectView;

