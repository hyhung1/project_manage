import { useMemo, useState, useEffect, useRef } from 'react';
import { Task, TaskComplexity, Project } from '../types';

interface GanttChartProps {
  tasks: Task[];
  projects?: Project[];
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

interface GanttRow {
  id: string;
  type: 'project' | 'task';
  projectId?: number;
  projectName?: string;
  task?: TaskWithDates;
  isExpanded?: boolean;
}

const GanttChart = ({ tasks, projects }: GanttChartProps) => {
  // Load expanded projects from localStorage
  const [expandedProjects, setExpandedProjects] = useState<Set<number>>(() => {
    try {
      const saved = localStorage.getItem('ganttExpandedProjects');
      if (saved) {
        return new Set(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error loading expanded projects:', error);
    }
    // Default: all projects expanded
    return new Set(projects?.map(p => p.id) || []);
  });

  // Save expanded projects to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem('ganttExpandedProjects', JSON.stringify(Array.from(expandedProjects)));
    } catch (error) {
      console.error('Error saving expanded projects:', error);
    }
  }, [expandedProjects]);

  // Ref for the scrollable container
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Save and restore scroll position
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    // Restore scroll position from localStorage
    const savedScrollPosition = localStorage.getItem('ganttScrollPosition');
    if (savedScrollPosition) {
      try {
        const scrollLeft = parseInt(savedScrollPosition, 10);
        // Use setTimeout to ensure the DOM is fully rendered
        setTimeout(() => {
          if (container) {
            container.scrollLeft = scrollLeft;
          }
        }, 100);
      } catch (error) {
        console.error('Error restoring scroll position:', error);
      }
    }

    // Save scroll position on scroll
    const handleScroll = () => {
      try {
        localStorage.setItem('ganttScrollPosition', container.scrollLeft.toString());
      } catch (error) {
        console.error('Error saving scroll position:', error);
      }
    };

    container.addEventListener('scroll', handleScroll);

    return () => {
      container.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const toggleProject = (projectId: number) => {
    setExpandedProjects(prev => {
      const newSet = new Set(prev);
      if (newSet.has(projectId)) {
        newSet.delete(projectId);
      } else {
        newSet.add(projectId);
      }
      return newSet;
    });
  };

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

  // Build gantt rows with project folders and tasks
  const ganttRows = useMemo((): GanttRow[] => {
    if (!projects || projects.length === 0) {
      // Fallback to flat task list if no projects provided
      return tasksWithDates.map((task, index) => ({
        id: `task-${task.id}-${index}`,
        type: 'task' as const,
        task
      }));
    }

    const rows: GanttRow[] = [];
    
    // Filter to only show projects with "On-going" status
    const ongoingProjects = projects.filter(project => project.status === 'On-going');
    
    ongoingProjects.forEach(project => {
      // Add project row
      rows.push({
        id: `project-${project.id}`,
        type: 'project',
        projectId: project.id,
        projectName: project.name,
        isExpanded: expandedProjects.has(project.id)
      });

      // Add task rows if project is expanded
      if (expandedProjects.has(project.id)) {
        const projectTasks = tasksWithDates.filter(
          task => task.project_name === project.name
        );
        projectTasks.forEach(task => {
          rows.push({
            id: `task-${project.id}-${task.id}`,
            type: 'task',
            projectId: project.id,
            task
          });
        });
      }
    });

    return rows;
  }, [projects, tasksWithDates, expandedProjects, tasks]);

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
    
    // Add padding: 3 days before the earliest task and 5 days after the latest task
    const min = new Date(Date.UTC(
      minDateRaw.getUTCFullYear(),
      minDateRaw.getUTCMonth(),
      minDateRaw.getUTCDate() - 3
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
      return ganttRows.map(() => ({ left: '0px', width: '0px', top: 0 }));
    }
    
    const dayWidth = 60; // Each day column is 60px wide
    const projectRowHeight = 50;
    const taskRowHeight = 45;
    
    let currentTop = 0;
    
    return ganttRows.map(row => {
      const rowTop = currentTop;
      
      if (row.type === 'project') {
        currentTop += projectRowHeight;
        return { left: '0px', width: '0px', top: rowTop };
      }
      
      currentTop += taskRowHeight;
      
      const task = row.task!;
      const startOffset = Math.floor((task.parsedStartDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const duration = Math.ceil((task.parsedEndDate.getTime() - task.parsedStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      
      const leftPx = Math.max(0, startOffset * dayWidth);
      const widthPx = Math.max(dayWidth * 0.5, duration * dayWidth);
      
      return { left: `${leftPx}px`, width: `${widthPx}px`, top: rowTop };
    });
  }, [ganttRows, minDate, dateRange]);

  // Calculate project marker positions with individual heights
  const projectMarkerPositions = useMemo(() => {
    if (!minDate || dateRange === 0 || !projects || projects.length === 0) return [];
    
    const dayWidth = 60;
    const projectRowHeight = 50;
    const taskRowHeight = 45;
    
    let currentTop = 0;
    
    return projects.map((project, idx) => {
      const startDate = parseDate(project.start_date);
      const endDate = parseDate(project.end_date);
      const startOffset = Math.floor((startDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      const endOffset = Math.floor((endDate.getTime() - minDate.getTime()) / (1000 * 60 * 60 * 24));
      
      // Calculate how many tasks belong to this project from ganttRows
      const projectRows = ganttRows.filter(row => 
        row.type === 'task' && row.projectId === project.id
      );
      const taskCount = projectRows.length;
      
      // Calculate the height for this project section (project row + task rows if expanded)
      const sectionHeight = projectRowHeight + (taskCount * taskRowHeight);
      const sectionTop = currentTop;
      
      // Move cursor for next project
      currentTop += sectionHeight;
      
      return {
        id: project.id,
        name: project.name,
        startDate,
        endDate,
        startDateStr: project.start_date,
        endDateStr: project.end_date,
        color: projectColors[idx % projectColors.length],
        startPx: startOffset * dayWidth,
        endPx: (endOffset + 1) * dayWidth,
        widthPx: ((endOffset - startOffset + 1) * dayWidth),
        topPx: sectionTop,
        heightPx: sectionHeight
      };
    });
  }, [projects, minDate, dateRange, projectColors, ganttRows]);

  const formattedDays = useMemo(() => {
    // Don't filter days - show all of them for accurate positioning
    return daysList.map(date => ({
      weekday: date.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      formatted: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
      isWeekend: date.getUTCDay() === 0 || date.getUTCDay() === 6
    }));
  }, [daysList]);

  // Calculate total height for gantt chart area
  const totalGanttHeight = useMemo(() => {
    const projectRowHeight = 50;
    const taskRowHeight = 45;
    
    return ganttRows.reduce((total, row) => {
      return total + (row.type === 'project' ? projectRowHeight : taskRowHeight);
    }, 0);
  }, [ganttRows]);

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
      <div className="flex border border-gray-300 rounded-lg overflow-hidden mb-8">
        <div className="w-[260px] flex-shrink-0 border-r border-gray-300 bg-gray-50">
          <div className="p-2 bg-gradient-primary text-white font-semibold uppercase tracking-wider h-16 flex items-center text-xs">
            Projects & Tasks
          </div>
          {ganttRows.map(row => {
            if (row.type === 'project') {
              return (
                <div 
                  key={row.id} 
                  className="px-3 py-2 h-[50px] border-b border-gray-300 flex items-center gap-2 bg-gradient-to-r from-primary/5 to-transparent cursor-pointer hover:from-primary/10 transition-all"
                  onClick={() => toggleProject(row.projectId!)}
                >
                  <button className="flex-shrink-0 w-5 h-5 flex items-center justify-center text-primary font-bold text-base hover:scale-110 transition-transform self-start mt-0.5">
                    {row.isExpanded ? '▼' : '▶'}
                  </button>
                  <div className="flex-1 min-w-0 flex items-center gap-2">
                    <span className="text-lg flex-shrink-0 self-start">📁</span>
                    <div className="font-bold text-gray-800 text-[13px] leading-tight overflow-hidden" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {row.projectName}
                      {(() => {
                        const project = projects?.find(p => p.id === row.projectId);
                        return project ? ` - ${project.revision}` : '';
                      })()}
                    </div>
                  </div>
                </div>
              );
            } else {
              const task = row.task!;
              return (
                <div key={row.id} className="h-[45px] border-b border-gray-200 flex items-center hover:bg-blue-50/30 transition-colors group relative">
                  {/* Vertical connection line to parent project */}
                  <div className="absolute left-[24px] top-0 bottom-0 w-px bg-gray-300"></div>
                  
                  <div className="flex items-center gap-2 flex-1 min-w-0 px-3 py-2 pl-8 relative z-10">
                    {/* Indentation line */}
                    <div className="flex items-center gap-2 flex-1 min-w-0 relative">
                      <div className="absolute left-[-16px] top-1/2 w-3 h-px bg-gray-300"></div>
                      <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary/60 group-hover:bg-primary group-hover:scale-125 transition-all"></div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-700 text-[12px] leading-tight truncate group-hover:text-primary transition-colors">
                          {task.title}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5 truncate flex items-center gap-1">
                          <span>👤</span>
                          <span>{task.assignee}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            }
          })}
        </div>

        <div ref={scrollContainerRef} className="flex-1 overflow-x-auto relative">
          <div className="bg-gradient-primary text-white h-16 sticky top-0 z-10 overflow-hidden" style={{ width: `${formattedDays.length * 60}px` }}>
            <div className="flex h-full">
              {formattedDays.map((day, index) => (
                <div
                  key={index}
                  className="flex-shrink-0 border-r border-white/20 text-center flex flex-col justify-center w-[60px] h-full relative"
                >
                  {day.isWeekend && (
                    <div className="absolute inset-0 bg-red-500/15"></div>
                  )}
                  <div className="relative z-10 px-2 py-2">
                    <div className={`text-[10px] uppercase tracking-wider mb-1 font-bold ${day.isWeekend ? 'text-red-200' : 'text-blue-200'}`}>{day.weekday}</div>
                    <div className={`text-sm font-bold ${day.isWeekend ? 'text-red-100' : 'text-white'}`}>{day.formatted}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex relative" style={{ height: `${totalGanttHeight}px` }}>
            {formattedDays.map((day, index) => (
              <div
                key={index}
                className={`flex-shrink-0 border-r border-gray-200 w-[60px] h-full ${day.isWeekend ? 'bg-gray-100' : ''}`}
              ></div>
            ))}
          </div>

          {/* Project Background Zones */}
          <div className="absolute top-[64px] left-0 w-full pointer-events-none z-[1]">
            {projectMarkerPositions.map((project, idx) => (
              <div 
                key={idx}
                className="absolute border-l-4 border-r-4"
                style={{ 
                  top: `${project.topPx}px`,
                  height: `${project.heightPx}px`,
                  left: `${project.startPx}px`,
                  width: `${project.widthPx}px`,
                  backgroundColor: project.color.bg,
                  borderLeftColor: project.color.border,
                  borderRightColor: project.color.border
                }}
              >
                {/* Project label at the top */}
                <div 
                  className="absolute top-1 left-1/2 transform -translate-x-1/2 text-[10px] font-bold px-2 py-0.5 rounded shadow-lg whitespace-nowrap"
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
          <div className="absolute top-[64px] left-0 w-full pointer-events-none z-[3]">
            {projectMarkerPositions.map((project, idx) => (
              <div key={idx}>
                {/* Start marker */}
                <div 
                  className="absolute w-[3px] shadow-lg"
                  style={{ 
                    top: `${project.topPx}px`,
                    height: `${project.heightPx}px`,
                    left: `${project.startPx}px`,
                    backgroundColor: project.color.border
                  }}
                >
                  <div 
                    className="absolute top-8 left-0 transform -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap shadow-lg text-white leading-tight"
                    style={{ backgroundColor: project.color.border }}
                  >
                    📅 START<br/>{project.startDateStr}
                  </div>
                </div>
                
                {/* End marker */}
                <div 
                  className="absolute w-[3px] shadow-lg"
                  style={{ 
                    top: `${project.topPx}px`,
                    height: `${project.heightPx}px`,
                    left: `${project.endPx}px`,
                    backgroundColor: project.color.border
                  }}
                >
                  <div 
                    className="absolute top-8 left-0 transform -translate-x-1/2 px-1.5 py-0.5 rounded text-[9px] font-bold whitespace-nowrap shadow-lg text-white leading-tight"
                    style={{ backgroundColor: project.color.border }}
                  >
                    🏁 END<br/>{project.endDateStr}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="absolute top-[64px] left-0 w-full pointer-events-none z-[5]">
            {ganttRows.map((row, index) => {
              if (row.type === 'project') {
                // No bar for project rows, just skip them
                return null;
              }
              
              const task = row.task!;
              const position = taskBarPositions[index];
              return (
                <div key={row.id} className="absolute h-[45px] w-full flex items-center py-1.5 pointer-events-auto" style={{ top: `${position.top}px` }}>
                  <div
                    className="relative h-7 min-w-[20px] rounded shadow-md cursor-pointer overflow-hidden hover:shadow-lg transition-shadow"
                    style={{
                      left: position.left,
                      width: position.width,
                      backgroundColor: getComplexityColor(task.complexity),
                    }}
                    title={`${task.project_name ? task.project_name + ' - ' : ''}${task.title} (${task.start_date} - ${task.end_date})`}
                  >
                    <div className="px-2 flex justify-between items-center h-full text-white">
                      <span className="font-semibold text-[11px] whitespace-nowrap overflow-hidden text-ellipsis flex-1 drop-shadow">{task.title}</span>
                      <span className="text-[10px] font-semibold ml-2 drop-shadow">{task.progress}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4 mt-8">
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
