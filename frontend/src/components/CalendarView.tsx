import { useMemo, useState } from 'react';
import { Task, TaskComplexity } from '../types';

interface CalendarViewProps {
  tasks: Task[];
}

const CalendarView = ({ tasks }: CalendarViewProps) => {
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
    
    return tasks.filter(task => {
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
                        {dayTasks.slice(0, 3).map(task => (
                          <div 
                            key={task.id} 
                            className="bg-gray-50 px-2 py-1 rounded cursor-pointer transition-transform hover:translate-x-0.5 overflow-hidden border-l-2"
                            style={{ borderLeftColor: getComplexityColor(task.complexity) }}
                            title={`${task.title} - ${task.assignee}`}
                          >
                            <span className="text-xs text-gray-800 font-medium whitespace-nowrap overflow-hidden text-ellipsis block">{task.title}</span>
                          </div>
                        ))}
                        {dayTasks.length > 3 && (
                          <div className="text-[11px] text-gray-600 font-medium px-2 py-1 text-center bg-gray-300 rounded mt-1">+{dayTasks.length - 3} more</div>
                        )}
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

      {/* Task Legend */}
      <div className="bg-gray-50 p-6 rounded-lg mb-6">
        <h4 className="text-gray-800 text-base mb-4 font-semibold">Task Legend</h4>
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-5 h-5 rounded bg-[#ff5722]"></div>
            <span>High Complexity</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-5 h-5 rounded bg-[#ff9800]"></div>
            <span>Medium Complexity</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <div className="w-5 h-5 rounded bg-[#4caf50]"></div>
            <span>Low Complexity</span>
          </div>
        </div>
      </div>

      {/* Monthly Summary */}
      <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white">
        <h4 className="text-base mb-4 opacity-95 font-semibold">📊 This Month</h4>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-6">
          <div className="text-center">
            <div className="text-4xl font-bold mb-2">
              {tasks.filter(t => {
                const taskMonth = new Date(t.start_date).getMonth();
                const taskYear = new Date(t.start_date).getFullYear();
                return taskMonth === month && taskYear === year;
              }).length}
            </div>
            <div className="text-sm opacity-90 uppercase tracking-wider">Tasks this month</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold mb-2">
              {tasks.filter(t => {
                const taskMonth = new Date(t.end_date).getMonth();
                const taskYear = new Date(t.end_date).getFullYear();
                return taskMonth === month && taskYear === year && t.status === 'done';
              }).length}
            </div>
            <div className="text-sm opacity-90 uppercase tracking-wider">Completed</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold mb-2">
              {tasks.filter(t => {
                const taskMonth = new Date(t.end_date).getMonth();
                const taskYear = new Date(t.end_date).getFullYear();
                const today = new Date().toISOString().split('T')[0];
                return taskMonth === month && taskYear === year && t.end_date < today && t.status !== 'done';
              }).length}
            </div>
            <div className="text-sm opacity-90 uppercase tracking-wider">Overdue</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
