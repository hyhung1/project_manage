import { useMemo } from 'react';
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

interface TaskWithDates extends Task {
  parsedStartDate: Date;
  parsedEndDate: Date;
}

const GanttChart = ({ tasks }: GanttChartProps) => {
  const parseDate = (dateStr: string): Date => {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const first = parseInt(parts[0], 10);
      const second = parseInt(parts[1], 10);
      const third = parseInt(parts[2], 10);
      
      if (first > 31) {
        const date = new Date(Date.UTC(first, second - 1, third, 0, 0, 0));
        return date;
      } else {
        const date = new Date(Date.UTC(third, second - 1, first, 0, 0, 0));
        return date;
      }
    }
    return new Date(dateStr);
  };

  // Project colors for visual distinction
  const projectColors = [
    { bg: 'rgba(59, 130, 246, 0.08)', border: '#3b82f6' },   // Blue
    { bg: 'rgba(168, 85, 247, 0.08)', border: '#a855f7' },   // Purple
    { bg: 'rgba(234, 179, 8, 0.08)', border: '#eab308' },    // Yellow
    { bg: 'rgba(239, 68, 68, 0.08)', border: '#ef4444' },    // Red
    { bg: 'rgba(34, 197, 94, 0.08)', border: '#22c55e' },    // Green
  ];

  // Group tasks by project and calculate project timelines
  const projectTimelines = useMemo(() => {
    const projects: Record<string, { 
      name: string; 
      startDate: Date; 
      endDate: Date;
      startDateStr: string;
      endDateStr: string;
      color: { bg: string; border: string };
    }> = {};
    
    let colorIndex = 0;
    tasks.forEach(task => {
      const projectName = task.project_name || 'Unassigned';
      const taskStart = parseDate(task.start_date);
      const taskEnd = parseDate(task.end_date);
      
      if (!projects[projectName]) {
        projects[projectName] = {
          name: projectName,
          startDate: taskStart,
          endDate: taskEnd,
          startDateStr: task.start_date,
          endDateStr: task.end_date,
          color: projectColors[colorIndex % projectColors.length]
        };
        colorIndex++;
      } else {
        if (taskStart < projects[projectName].startDate) {
          projects[projectName].startDate = taskStart;
          projects[projectName].startDateStr = task.start_date;
        }
        if (taskEnd > projects[projectName].endDate) {
          projects[projectName].endDate = taskEnd;
          projects[projectName].endDateStr = task.end_date;
        }
      }
    });
    
    return Object.values(projects);
  }, [tasks]);

  const tasksWithDates = useMemo(() => {
    return tasks.map(task => ({
      ...task,
      parsedStartDate: parseDate(task.start_date),
      parsedEndDate: parseDate(task.end_date)
    }));
  }, [tasks]);

  const { minDate, maxDate, dateRange, daysList }: DateRange = useMemo(() => {
    if (tasksWithDates.length === 0) {
      return { minDate: new Date(), maxDate: new Date(), dateRange: 0, daysList: [] };
    }

    const dates = tasksWithDates.flatMap(task => [
      task.parsedStartDate,
      task.parsedEndDate
    ]);

    const minTime = Math.min(...dates.map(d => d.getTime()));
    const maxTime = Math.max(...dates.map(d => d.getTime()));
    
    // Create dynamic date range based on actual task dates with padding
    const minDateRaw = new Date(minTime);
    const maxDateRaw = new Date(maxTime);
    
    // Add padding: 5 days before the earliest task and 5 days after the latest task
    const min = new Date(Date.UTC(
      minDateRaw.getUTCFullYear(),
      minDateRaw.getUTCMonth(),
      minDateRaw.getUTCDate() - 5
    ));
    
    const max = new Date(Date.UTC(
      maxDateRaw.getUTCFullYear(),
      maxDateRaw.getUTCMonth(),
      maxDateRaw.getUTCDate() + 5
    ));

    const range = Math.ceil((max.getTime() - min.getTime()) / (1000 * 60 * 60 * 24));
    
    const days: Date[] = [];
    for (let i = 0; i <= range; i++) {
      const date = new Date(min.getTime());
      date.setUTCDate(date.getUTCDate() + i);
      days.push(date);
    }

    return { minDate: min, maxDate: max, dateRange: range, daysList: days };
  }, [tasksWithDates]);

  const taskBarPositions = useMemo(() => {
    if (!minDate || dateRange === 0) {
      return tasksWithDates.map(() => ({ left: '0px', width: '0px' }));
    }
    
    const dayWidth = 50; // Each day column is 50px wide
    
    return tasksWithDates.map(task => {
      const startOffset = Math.floor((task.parsedStartDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const duration = Math.ceil((task.parsedEndDate.getTime() - task.parsedStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      const leftPx = Math.max(0, startOffset * dayWidth);
      const widthPx = Math.max(dayWidth * 0.5, duration * dayWidth);
      
      return { left: `${leftPx}px`, width: `${widthPx}px` };
    });
  }, [tasksWithDates, minDate, dateRange]);

  // Calculate project marker positions
  const projectMarkerPositions = useMemo(() => {
    if (!minDate || dateRange === 0) return [];
    
    const dayWidth = 50;
    
    return projectTimelines.map(project => {
      const startOffset = Math.floor((project.startDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const endOffset = Math.floor((project.endDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      
      return {
        ...project,
        startPx: startOffset * dayWidth,
        endPx: (endOffset + 1) * dayWidth,
        widthPx: ((endOffset - startOffset + 1) * dayWidth)
      };
    });
  }, [projectTimelines, minDate, dateRange]);

  const formattedDays = useMemo(() => {
    // Don't filter days - show all of them for accurate positioning
    return daysList.map(date => ({
      weekday: date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      formatted: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      isWeekend: date.getUTCDay() === 0 || date.getUTCDay() === 6
    }));
  }, [daysList]);

  const getComplexityColor = (complexity: TaskComplexity): string => {
    const colors: Record<TaskComplexity, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722'
    };
    return colors[complexity];
  };

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="flex justify-end items-center mb-8">
        <div className="flex items-center gap-4 text-sm text-gray-600">
          <span className="font-medium">Complexity:</span>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-[#ff5722]"></span>
            <span>High</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-[#ff9800]"></span>
            <span>Medium</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-[#4caf50]"></span>
            <span>Low</span>
          </div>
        </div>
      </div>

      <div className="flex border border-gray-300 rounded-lg overflow-hidden mb-8">
        <div className="w-[180px] flex-shrink-0 border-r border-gray-300 bg-gray-50">
          <div className="p-2 bg-gradient-primary text-white font-semibold uppercase tracking-wider h-20 flex items-center text-xs">
            Tasks
          </div>
          {tasks.map(task => (
            <div key={task.id} className="p-2 h-[70px] border-b border-gray-300 flex items-center gap-1">
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-800 text-[11px] overflow-hidden text-ellipsis leading-tight" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {task.project_name && <span className="text-primary font-bold">{task.project_name} - </span>}
                  {task.title}
                </div>
                <div className="text-[9px] text-gray-600 mt-0.5 truncate">{task.assignee}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex-1 overflow-x-auto relative">
          <div className="flex bg-gradient-primary text-white h-20 sticky top-0 z-10">
            {formattedDays.map((day, index) => (
              <div
                key={index}
                className={`flex-shrink-0 px-2 py-2 border-r border-white/20 text-center flex flex-col justify-center w-[50px] ${day.isWeekend ? 'bg-black/10' : ''}`}
              >
                <div className="text-xs uppercase tracking-wider mb-1 opacity-90">{day.weekday}</div>
                <div className="text-sm font-semibold">{day.formatted}</div>
              </div>
            ))}
          </div>

          <div className="flex relative" style={{ height: `${tasks.length * 70}px` }}>
            {formattedDays.map((day, index) => (
              <div
                key={index}
                className={`flex-shrink-0 border-r border-gray-300 w-[50px] h-full ${day.isWeekend ? 'bg-gray-100' : ''}`}
              ></div>
            ))}
          </div>

          {/* Project Background Zones */}
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-[1]">
            {projectMarkerPositions.map((project, idx) => (
              <div 
                key={idx}
                className="absolute top-0 bottom-0 border-l-4 border-r-4"
                style={{ 
                  left: `${project.startPx}px`,
                  width: `${project.widthPx}px`,
                  backgroundColor: project.color.bg,
                  borderLeftColor: project.color.border,
                  borderRightColor: project.color.border
                }}
              >
                {/* Project label at the top */}
                <div 
                  className="absolute top-2 left-1/2 transform -translate-x-1/2 text-xs font-bold px-3 py-1 rounded shadow-lg whitespace-nowrap"
                  style={{ 
                    backgroundColor: project.color.border,
                    color: 'white'
                  }}
                >
                  📁 {project.name}
                </div>
              </div>
            ))}
          </div>

          {/* Project Start/End Markers */}
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-[3]">
            {projectMarkerPositions.map((project, idx) => (
              <div key={idx}>
                {/* Start marker */}
                <div 
                  className="absolute top-0 bottom-0 w-[4px] shadow-lg"
                  style={{ 
                    left: `${project.startPx}px`,
                    backgroundColor: project.color.border
                  }}
                >
                  <div 
                    className="absolute top-12 left-0 transform -translate-x-1/2 px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap shadow-lg text-white"
                    style={{ backgroundColor: project.color.border }}
                  >
                    📅 START<br/>{project.startDateStr}
                  </div>
                </div>
                
                {/* End marker */}
                <div 
                  className="absolute top-0 bottom-0 w-[4px] shadow-lg"
                  style={{ 
                    left: `${project.endPx}px`,
                    backgroundColor: project.color.border
                  }}
                >
                  <div 
                    className="absolute top-12 left-0 transform -translate-x-1/2 px-2 py-1 rounded text-[10px] font-bold whitespace-nowrap shadow-lg text-white"
                    style={{ backgroundColor: project.color.border }}
                  >
                    🏁 END<br/>{project.endDateStr}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="absolute top-[80px] left-0 w-full pointer-events-none z-[5]">
            {tasksWithDates.map((task, index) => {
              const position = taskBarPositions[index];
              return (
                <div key={task.id} className="absolute h-[70px] w-full flex items-center py-2 pointer-events-auto" style={{ top: `${index * 70}px` }}>
                  <div
                    className="relative h-10 min-w-[20px] rounded-md shadow-md cursor-pointer overflow-hidden"
                    style={{
                      left: position.left,
                      width: position.width,
                      backgroundColor: getComplexityColor(task.complexity),
                    }}
                    title={`${task.project_name ? task.project_name + ' - ' : ''}${task.title} (${task.start_date} - ${task.end_date})`}
                  >
                    <div className="relative z-[2] px-3 flex justify-between items-center h-full text-white">
                      <span className="font-semibold text-sm whitespace-nowrap overflow-hidden text-ellipsis flex-1 drop-shadow">{task.title}</span>
                      <span className="text-xs font-semibold ml-2 drop-shadow">{task.progress}%</span>
                    </div>
                    <div className="absolute top-0 left-0 h-full bg-white/30 z-[1] transition-all" style={{ width: `${task.progress}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4 mt-8">
        <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white">
          <h4 className="text-base mb-4 font-semibold">📊 Overall Timeline</h4>
          <p className="mb-2 text-sm opacity-95">Start: {minDate.toLocaleDateString('en-US', { timeZone: 'UTC' })}</p>
          <p className="mb-2 text-sm opacity-95">End: {maxDate.toLocaleDateString('en-US', { timeZone: 'UTC' })}</p>
          <p className="mb-2 text-sm opacity-95">Duration: {dateRange} days</p>
        </div>
        
        {projectMarkerPositions.map((project, idx) => (
          <div key={idx} className="bg-white px-6 py-6 rounded-lg shadow-lg border-l-8" style={{ borderLeftColor: project.color.border }}>
            <h4 className="text-base mb-4 font-bold" style={{ color: project.color.border }}>📁 {project.name}</h4>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold" style={{ color: project.color.border }}>📅 START:</span>
              <span className="text-sm text-gray-700 font-semibold">{project.startDateStr}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold" style={{ color: project.color.border }}>🏁 END:</span>
              <span className="text-sm text-gray-700 font-semibold">{project.endDateStr}</span>
            </div>
          </div>
        ))}
        
        <div className="bg-gradient-primary px-6 py-6 rounded-lg text-white">
          <h4 className="text-base mb-4 font-semibold">📈 Progress Overview</h4>
          <p className="mb-2 text-sm opacity-95">
            Average Progress: {tasks.length > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length) : 0}%
          </p>
          <p className="mb-2 text-sm opacity-95">Tasks on Track: {tasks.filter(t => t.progress > 50).length}/{tasks.length}</p>
        </div>
      </div>
    </div>
  );
};

export default GanttChart;
