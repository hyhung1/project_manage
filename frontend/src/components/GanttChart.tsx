import { useMemo } from 'react';
import './GanttChart.css';
import { Task, TaskComplexity } from '../types';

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

  const { minDate, maxDate, dateRange, daysList }: DateRange = useMemo(() => {
    if (tasks.length === 0) {
      return { minDate: new Date(), maxDate: new Date(), dateRange: 0, daysList: [] };
    }

    const dates = tasks.flatMap(task => [
      parseDate(task.start_date),
      parseDate(task.end_date)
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
    const start = parseDate(startDate);
    const end = parseDate(endDate);
    
    const startOffset = Math.floor((start.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
    const duration = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const left = (startOffset / dateRange) * 100;
    const width = (duration / dateRange) * 100;
    
    return { left: `${left}%`, width: `${width}%` };
  };

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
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
            <span className="legend-color" style={{ backgroundColor: '#ff5722' }}></span>
            <span>High Complexity</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#ff9800' }}></span>
            <span>Medium Complexity</span>
          </div>
          <div className="legend-item">
            <span className="legend-color" style={{ backgroundColor: '#4caf50' }}></span>
            <span>Low Complexity</span>
          </div>
        </div>
      </div>

      <div className="gantt-container">
        <div className="gantt-sidebar">
          <div className="gantt-sidebar-header">Tasks</div>
          {tasks.map(task => (
            <div key={task.id} className="gantt-task-name">
              <div className="task-info">
                <div className="task-title-small">
                  {task.project_name && <span className="project-prefix">{task.project_name} - </span>}
                  {task.title}
                </div>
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

          <div className="gantt-timeline" style={{ height: `${tasks.length * 70}px` }}>
            {daysList.map((date, index) => (
              <div
                key={index}
                className={`gantt-day-column ${isWeekend(date) ? 'weekend' : ''}`}
                style={{ width: `${100 / dateRange}%`, height: '100%' }}
              ></div>
            ))}
          </div>

          <div className="gantt-bars">
            {tasks.map((task, index) => {
              const position = calculateBarPosition(task.start_date, task.end_date);
              return (
                <div key={task.id} className="gantt-bar-row" style={{ top: `${80 + (index * 70)}px` }}>
                  <div
                    className="gantt-bar"
                    style={{
                      ...position,
                      backgroundColor: getComplexityColor(task.complexity),
                    }}
                    title={`${task.project_name ? task.project_name + ' - ' : ''}${task.title} (${task.start_date} - ${task.end_date})`}
                  >
                    <div className="gantt-bar-content">
                      <span className="gantt-bar-title">{task.title}</span>
                      <span className="gantt-bar-progress">{task.progress}%</span>
                    </div>
                    <div className="gantt-bar-progress-fill" style={{ width: `${task.progress}%` }}></div>
                  </div>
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

