import { useMemo, useState } from 'react';
import { Task, TaskComplexity, Project } from '../types';

interface CalendarViewProps {
  tasks: Task[];
  projects?: Project[];
}

const CalendarView = ({ tasks, projects = [] }: CalendarViewProps) => {
  const parseDate = (dateStr: string): Date => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      return new Date(Date.UTC(year, month, day, 0, 0, 0));
    }
    return new Date(dateStr);
  };

  // Always start with current date (today's month)
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');

  const { year, month, daysInMonth, firstDayOfMonth, calendarDays } = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }
    
    return { year, month, daysInMonth, firstDayOfMonth, calendarDays: days };
  }, [currentDate]);

  const getTasksForDate = (day: number): Task[] => {
    if (!day) return [];
    
    const currentDateObj = new Date(year, month, day);
    currentDateObj.setHours(0, 0, 0, 0);
    
    // Filter tasks to only include those from "On-going" projects
    const ongoingProjectIds = new Set(
      projects.filter(p => p.status === 'On-going').map(p => p.id)
    );
    
    return tasks.filter(task => {
      // Skip tasks from non-ongoing projects
      if (task.project_id && !ongoingProjectIds.has(task.project_id)) {
        return false;
      }
      
      const startDate = parseDate(task.start_date);
      const endDate = parseDate(task.end_date);
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
      return currentDateObj >= startDate && currentDateObj <= endDate;
    });
  };

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
  };

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const today = () => {
    setCurrentDate(new Date());
  };

  const isToday = (day: number): boolean => {
    const today = new Date();
    return day === today.getDate() && 
           month === today.getMonth() && 
           year === today.getFullYear();
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="mb-8">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-primary text-2xl font-bold">{monthNames[month]} {year}</h3>
          <div className="flex gap-2 items-center">
            <button className="bg-gray-100 text-gray-800 border border-gray-300 px-4 py-2 rounded-lg text-base cursor-pointer transition-all font-semibold hover:bg-gray-200" onClick={previousMonth}>‹</button>
            <button className="bg-gray-100 text-gray-800 border border-gray-300 px-4 py-2 rounded-lg text-base cursor-pointer transition-all font-semibold hover:bg-gray-200" onClick={today}>Today</button>
            <button className="bg-gray-100 text-gray-800 border border-gray-300 px-4 py-2 rounded-lg text-base cursor-pointer transition-all font-semibold hover:bg-gray-200" onClick={nextMonth}>›</button>
            <div className="flex gap-0 bg-gray-100 rounded-lg p-1 ml-2">
            <button className={`px-4 py-2 rounded-md cursor-pointer transition-all font-medium ${viewMode === 'month' ? 'bg-white text-primary shadow-sm' : 'bg-transparent text-gray-600'}`} onClick={() => setViewMode('month')}>
              Month
            </button>
            <button className={`px-4 py-2 rounded-md cursor-pointer transition-all font-medium ${viewMode === 'week' ? 'bg-white text-primary shadow-sm' : 'bg-transparent text-gray-600'}`} onClick={() => setViewMode('week')}>
              Week
            </button>
            </div>
          </div>
        </div>
      </div>

      {viewMode === 'month' ? (
        <div className="mb-8">
          <div className="grid grid-cols-7 gap-px bg-gray-300 rounded-t-lg overflow-hidden">
            {weekDays.map(day => (
              <div key={day} className="bg-gradient-primary text-white p-4 text-center font-semibold text-sm uppercase tracking-wider">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-gray-300 rounded-b-lg overflow-hidden">
            {calendarDays.map((day, index) => {
              const dayTasks = day ? getTasksForDate(day) : [];
              return (
                <div 
                  key={index} 
                  className={`bg-white min-h-[120px] p-3 relative transition-colors ${!day ? 'bg-gray-100' : ''} ${isToday(day || 0) ? 'bg-indigo-50 shadow-inner' : 'hover:bg-gray-50'} ${isToday(day || 0) ? 'ring-2 ring-inset ring-primary' : ''}`}
                >
                  {day && (
                    <>
                      <div className={`font-semibold text-gray-800 text-base mb-2 ${isToday(day) ? 'text-primary text-lg font-bold' : ''}`}>{day}</div>
                      <div className="flex flex-col gap-1">
                        {(() => {
                          // Get unique project names for this day
                          const uniqueProjects = Array.from(new Set(dayTasks.map(task => task.project_name).filter(Boolean)));
                          return (
                            <>
                              {uniqueProjects.slice(0, 3).map((projectName, idx) => {
                                const project = projects.find(p => p.name === projectName);
                                return (
                                  <div 
                                    key={idx} 
                                    className="bg-gray-50 px-2 py-1 rounded cursor-pointer transition-transform hover:translate-x-0.5 overflow-hidden border-l-2 border-l-primary"
                                    title={`${projectName}${project ? ` - ${project.revision}` : ''}`}
                                  >
                                    <span className="text-sm text-gray-800 font-medium whitespace-nowrap overflow-hidden text-ellipsis block">
                                      {projectName}{project ? ` - ${project.revision}` : ''}
                                    </span>
                                  </div>
                                );
                              })}
                              {uniqueProjects.length > 3 && (
                                <div className="text-[11px] text-gray-600 font-medium px-2 py-1 text-center bg-gray-300 rounded mt-1">+{uniqueProjects.length - 3} more</div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mb-8 p-12 text-center bg-gray-50 rounded-lg">
          <p className="text-lg text-gray-600">Week view - Coming soon! 🚀</p>
        </div>
      )}
    </div>
  );
};

export default CalendarView;
