import { useMemo } from 'react';
import './GanttChart.css';
import { Task, TaskPriority } from '../types';

interface GanttChartProps {
  tasks: Task[];
}

interface DateRange {
  minDate: Date;
  maxDate: Date;
  dateRange: number;
  daysList: Date[];
}

const GanttChart = ({ tasks }: GanttChartProps) => {
  const { minDate, maxDate, dateRange, daysList }: DateRange = useMemo(() => {
    if (tasks.length === 0) {
      return { minDate: new Date(), maxDate: new Date(), dateRange: 0, daysList: [] };
    }

    const dates = tasks.flatMap(task => [
      new Date(task.start_date),
      new Date(task.end_date)
    ]);

    const min = new Date(Math.min(...dates.map(d => d.getTime())));
    const max = new Date(Math.max(...dates.map(d => d.getTime())));
    
    // Add some padding
    min.setDate(min.getDate() - 2);
    max.setDate(max.getDate() + 2);

    const range = Math.ceil((max.getTime() - min.getTime()) / (1000 * 60 * 60 * 24));
    
    const days: Date[] = [];
    for (let i = 0; i <= range; i++) {
      const date = new Date(min);
      date.setDate(date.getDate() + i);
      days.push(date);
    }

    return { minDate: min, maxDate: max, dateRange: range, daysList: days };
  }, [tasks]);

  const calculateBarPosition = (startDate: string, endDate: string): { left: string; width: string } => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const startOffset = Math.floor((start.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
    const duration = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const left = (startOffset / dateRange) * 100;
    const width = (duration / dateRange) * 100;
    
    return { left: `${left}%`, width: `${width}%` };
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

  const formatDate = (date: Date): string => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isWeekend = (date: Date): boolean => {
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  return (
    <div className="gantt-chart">
      <div className="gantt-header">
        <h2>Gantt Chart</h2>
        <div className="gantt-legend">
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#f44336' }}></span>
            <span>Urgent</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#ff5722' }}></span>
            <span>High</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#ff9800' }}></span>
            <span>Medium</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#4caf50' }}></span>
            <span>Low</span>
          </div>
        </div>
      </div>

      <div className="gantt-container">
        <div className="gantt-sidebar">
          <div className="gantt-sidebar-header">Tasks</div>
          {tasks.map(task => (
            <div key={task.id} className="gantt-task-name">
              <div className="task-id">#{task.id}</div>
              <div className="task-info">
                <div className="task-title-small">{task.title}</div>
                <div className="task-assignee-small">{task.assignee}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="gantt-timeline-wrapper">
          <div className="gantt-timeline-header">
            {daysList.map((date, index) => (
              <div
                key={index}
                className={`gantt-day-header ${isWeekend(date) ? 'weekend' : ''}`}
                style={{ width: `${100 / dateRange}%` }}
              >
                <div className="day-name">{date.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                <div className="day-date">{formatDate(date)}</div>
              </div>
            ))}
          </div>

          <div className="gantt-timeline">
            {daysList.map((date, index) => (
              <div
                key={index}
                className={`gantt-day-column ${isWeekend(date) ? 'weekend' : ''}`}
                style={{ width: `${100 / dateRange}%` }}
              ></div>
            ))}
          </div>

          <div className="gantt-bars">
            {tasks.map((task, index) => {
              const position = calculateBarPosition(task.start_date, task.end_date);
              return (
                <div key={task.id} className="gantt-bar-row" style={{ top: `${index * 70}px` }}>
                  <div
                    className="gantt-bar"
                    style={{
                      ...position,
                      backgroundColor: getPriorityColor(task.priority),
                    }}
                    title={`${task.title} (${task.start_date} - ${task.end_date})`}
                  >
                    <div className="gantt-bar-content">
                      <span className="gantt-bar-title">{task.title}</span>
                      <span className="gantt-bar-progress">{task.progress}%</span>
                    </div>
                    <div className="gantt-bar-progress-fill" style={{ width: `${task.progress}%` }}></div>
                  </div>
                  
                  {task.dependencies && task.dependencies.length > 0 && (
                    <div className="task-dependencies">
                      {task.dependencies.map(depId => {
                        const depTask = tasks.find(t => t.id === depId);
                        if (!depTask) return null;
                        return (
                          <div key={depId} className="dependency-indicator" title={`Depends on: ${depTask.title}`}>
                            ← #{depId}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="gantt-info">
        <div className="info-card">
          <h4>📊 Project Timeline</h4>
          <p>Start: {minDate.toLocaleDateString()}</p>
          <p>End: {maxDate.toLocaleDateString()}</p>
          <p>Duration: {dateRange} days</p>
        </div>
        <div className="info-card">
          <h4>📈 Progress Overview</h4>
          <p>
            Average Progress: {Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length)}%
          </p>
          <p>Tasks on Track: {tasks.filter(t => t.progress > 50).length}/{tasks.length}</p>
        </div>
      </div>
    </div>
  );
};

export default GanttChart;

