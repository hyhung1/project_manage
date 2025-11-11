import { useMemo, useState } from 'react';
import './CalendarView.css';
import { Task, TaskPriority } from '../types';

interface CalendarViewProps {
  tasks: Task[];
}

const CalendarView = ({ tasks }: CalendarViewProps) => {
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
    
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return tasks.filter(task => {
      const startDate = task.start_date;
      const endDate = task.end_date;
      return dateStr >= startDate && dateStr <= endDate;
    });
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
    <div className="calendar-view">
      <div className="calendar-header">
        <div className="calendar-title">
          <h2>📅 Calendar View</h2>
          <div className="calendar-controls">
            <button className="btn-secondary" onClick={previousMonth}>‹</button>
            <button className="btn-secondary" onClick={today}>Today</button>
            <button className="btn-secondary" onClick={nextMonth}>›</button>
          </div>
        </div>
        <div className="calendar-meta">
          <h3>{monthNames[month]} {year}</h3>
          <div className="view-toggle">
            <button 
              className={viewMode === 'month' ? 'active' : ''}
              onClick={() => setViewMode('month')}
            >
              Month
            </button>
            <button 
              className={viewMode === 'week' ? 'active' : ''}
              onClick={() => setViewMode('week')}
            >
              Week
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'month' ? (
        <div className="calendar-grid">
          <div className="calendar-weekdays">
            {weekDays.map(day => (
              <div key={day} className="weekday-header">{day}</div>
            ))}
          </div>
          <div className="calendar-days">
            {calendarDays.map((day, index) => {
              const dayTasks = day ? getTasksForDate(day) : [];
              return (
                <div 
                  key={index} 
                  className={`calendar-day ${!day ? 'empty' : ''} ${isToday(day || 0) ? 'today' : ''}`}
                >
                  {day && (
                    <>
                      <div className="day-number">{day}</div>
                      <div className="day-tasks">
                        {dayTasks.slice(0, 3).map(task => (
                          <div 
                            key={task.id} 
                            className="calendar-task"
                            style={{ borderLeftColor: getPriorityColor(task.priority) }}
                            title={`${task.title} - ${task.assignee}`}
                          >
                            <span className="task-title-mini">{task.title}</span>
                          </div>
                        ))}
                        {dayTasks.length > 3 && (
                          <div className="task-more">+{dayTasks.length - 3} more</div>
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
        <div className="week-view">
          <p className="feature-note">Week view - Coming soon! 🚀</p>
        </div>
      )}

      {/* Task Legend */}
      <div className="calendar-legend">
        <h4>Task Legend</h4>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#f44336' }}></div>
            <span>Urgent</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#ff5722' }}></div>
            <span>High Priority</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#ff9800' }}></div>
            <span>Medium Priority</span>
          </div>
          <div className="legend-item">
            <div className="legend-color" style={{ backgroundColor: '#4caf50' }}></div>
            <span>Low Priority</span>
          </div>
        </div>
      </div>

      {/* Monthly Summary */}
      <div className="monthly-summary">
        <h4>📊 This Month</h4>
        <div className="summary-grid">
          <div className="summary-item">
            <div className="summary-value">
              {tasks.filter(t => {
                const taskMonth = new Date(t.start_date).getMonth();
                const taskYear = new Date(t.start_date).getFullYear();
                return taskMonth === month && taskYear === year;
              }).length}
            </div>
            <div className="summary-label">Tasks this month</div>
          </div>
          <div className="summary-item">
            <div className="summary-value">
              {tasks.filter(t => {
                const taskMonth = new Date(t.end_date).getMonth();
                const taskYear = new Date(t.end_date).getFullYear();
                return taskMonth === month && taskYear === year && t.status === 'done';
              }).length}
            </div>
            <div className="summary-label">Completed</div>
          </div>
          <div className="summary-item">
            <div className="summary-value">
              {tasks.filter(t => {
                const taskMonth = new Date(t.end_date).getMonth();
                const taskYear = new Date(t.end_date).getFullYear();
                const today = new Date().toISOString().split('T')[0];
                return taskMonth === month && taskYear === year && t.end_date < today && t.status !== 'done';
              }).length}
            </div>
            <div className="summary-label">Overdue</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;

