import { useMemo } from 'react';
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
    const parseDate = (dateStr: string): Date => {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }
      return new Date(dateStr);
    };

    const start = parseDate(startDate);
    const end = parseDate(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return diffDays;
  };

  return (
    <div className="px-2 pb-8 max-w-[1550px]">
      {projects.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-lg">
          <p>No projects available</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-8 justify-start">
          {projects.map(project => {
            const stats = calculateProjectStats(project.tasks);
            
            return (
              <div key={project.id} className="bg-white rounded-xl shadow-md p-5 w-[482px] flex-shrink-0">
                <div className="mb-4 pb-2 border-b-2 border-gray-200 flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <h3 className="text-gray-800 text-lg m-0 mb-2 font-semibold">{project.name}</h3>
                    <div className="flex justify-between items-center gap-4">
                      <p className="text-gray-600 m-0 text-[15px] font-medium flex items-center gap-2">
                        <span>{project.start_date}</span>
                        <span className="mx-1">→</span>
                        <span>{project.end_date}</span>
                      </p>
                      <p className="text-gray-500 m-0 text-sm font-medium">
                        (Total days: {calculateDaysBetween(project.start_date, project.end_date)} days)
                      </p>
                    </div>
                  </div>
                  <div 
                    className="px-3 py-2 rounded-md text-[13px] text-white font-semibold whitespace-nowrap flex-shrink-0"
                    style={{ backgroundColor: getProjectTypeColor(project.type) }}
                  >
                    {project.type}
                  </div>
                </div>

                <div className="mb-2 p-3 bg-gray-50 rounded-md">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-semibold text-gray-800 text-xs">Overall Progress</span>
                    <span className="font-bold text-primary text-sm">{stats.completionRate}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-300 rounded-full overflow-hidden mb-2">
                    <div 
                      className="h-full rounded-full transition-all" 
                      style={{ 
                        width: `${stats.completionRate}%`,
                        backgroundColor: stats.completionRate === 100 ? '#4caf50' : '#667eea'
                      }}
                    ></div>
                  </div>
                  <div className="flex gap-3 text-[11px] text-gray-600">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      {stats.completed} Completed
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      {stats.inProgress} In Progress
                    </span>
                  </div>
                </div>

                <div className="mt-1">
                  <h4 className="text-base text-gray-800 m-0 mb-4 font-semibold">Tasks ({project.tasks.length})</h4>
                  <div className="grid grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
                    {project.tasks.map(task => (
                      <div key={task.id} className="flex gap-2.5 p-2.5 bg-white border border-gray-300 rounded-lg">
                        <div className="w-1 rounded flex-shrink-0" style={{ backgroundColor: getStatusColor(task.status) }}></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-center mb-1.5 gap-2">
                            <span className="font-semibold text-gray-800 text-[15px] flex-1">{task.title}</span>
                            <span 
                              className="px-2 py-0.5 rounded-xl text-[11px] text-white font-semibold uppercase whitespace-nowrap" 
                              style={{ backgroundColor: getComplexityColor(task.complexity) }}
                            >
                              {task.complexity}
                            </span>
                          </div>
                          <div className="flex gap-4 mb-1 text-[13px] text-gray-600 flex-wrap">
                            <span className="flex items-center gap-1.5">👤 {task.assignee}</span>
                          </div>
                          <div className="flex gap-2 mb-1 text-[13px] items-center">
                            <span 
                              className="px-2 py-0.5 rounded-xl text-xs text-white font-semibold" 
                              style={{ backgroundColor: getStatusColor(task.status) }}
                            >
                              {getStatusLabel(task.status)}
                            </span>
                            <span className="font-semibold text-primary">{task.progress}%</span>
                            <strong className="text-gray-800">({calculateDaysBetween(task.start_date, task.end_date)} days)</strong>
                          </div>
                          <div className="text-[13px] text-gray-500 mb-0 flex flex-col gap-0.5">
                            <div className="flex gap-2">
                              <span className="font-semibold text-gray-700 min-w-[35px]">Start:</span>
                              <span className="text-gray-600">{task.start_date}</span>
                            </div>
                            <div className="flex gap-2">
                              <span className="font-semibold text-gray-700 min-w-[35px]">End:</span>
                              <span className="text-gray-600">{task.end_date}</span>
                            </div>
                          </div>
                          {task.description && (
                            <p className="text-[13px] text-gray-600 mt-1.5 mb-0 leading-tight">{task.description}</p>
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
