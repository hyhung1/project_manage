import { useState } from 'react';
import { Task, TaskStatus, TaskComplexity, TaskUpdate } from '../types';

interface KanbanBoardProps {
  tasks: Task[];
  onUpdateTask: (taskId: number, updates: TaskUpdate) => Promise<void>;
}

interface Column {
  id: TaskStatus;
  title: string;
  color: string;
}

const KanbanBoard = ({ tasks, onUpdateTask }: KanbanBoardProps) => {
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);

  const columns: Column[] = [
    { id: 'in_progress', title: 'In Progress', color: '#2196f3' },
    { id: 'done', title: 'Done', color: '#4caf50' }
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
      onUpdateTask(draggedTask.id, { status: newStatus });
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

  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter(task => task.status === status);
  };

  const splitTasksIntoColumns = (statusTasks: Task[], numColumns: number): Task[][] => {
    const columns: Task[][] = Array.from({ length: numColumns }, () => []);
    statusTasks.forEach((task, index) => {
      columns[index % numColumns].push(task);
    });
    return columns;
  };

  const getComplexityIcon = (complexity: TaskComplexity): string => {
    const icons: Record<TaskComplexity, string> = {
      high: '🔴',
      medium: '🟡',
      low: '🟢'
    };
    return icons[complexity];
  };

  return (
    <div className="bg-white rounded-xl p-8 shadow-lg">
      <div className="grid grid-cols-2 gap-6 mb-8 max-w-full">
        {columns.map(column => {
          const columnTasks = getTasksByStatus(column.id);
          const splitColumns = splitTasksIntoColumns(columnTasks, 3);
          
          return (
            <div key={column.id} className="flex flex-col">
              <div className="px-5 py-3.5 bg-white border-t-4 rounded-t-lg flex justify-center items-center gap-3 shadow-md" style={{ borderTopColor: column.color }}>
                <h3 className="text-gray-800 text-base uppercase tracking-wider m-0 font-bold">{column.title}</h3>
                <span className="bg-gradient-primary text-white px-2.5 py-0.5 rounded-lg text-xs font-semibold">{columnTasks.length}</span>
              </div>
              
              <div className="grid grid-cols-3 gap-3">
                {splitColumns.map((subColumnTasks, subIndex) => (
                  <div
                    key={`${column.id}-${subIndex}`}
                    className="bg-gray-50 rounded-lg overflow-hidden flex flex-col min-h-[600px] min-w-[180px]"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, column.id)}
                  >
                    <div className="flex-1 p-2 overflow-y-auto flex flex-col gap-2">
                      {subColumnTasks.map(task => (
                  <div
                    key={task.id}
                    className="bg-white rounded-md p-2.5 shadow-sm cursor-move transition-all hover:-translate-y-px hover:shadow-md border-l-2 border-transparent active:opacity-80 active:cursor-grabbing"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task)}
                  >
                    <div className="flex justify-between items-center gap-2 mb-1">
                      <h4 className="text-gray-800 text-base m-0 leading-tight font-semibold flex-1">{task.title}</h4>
                      <span
                        className="px-1.5 py-0.5 rounded text-xs flex-shrink-0"
                        style={{ backgroundColor: getComplexityColor(task.complexity) }}
                        title={`Complexity: ${task.complexity}`}
                      >
                        {getComplexityIcon(task.complexity)}
                      </span>
                    </div>
                    {task.project_name && (
                      <div className="text-primary text-[11px] mt-2 mb-1 font-medium flex items-center gap-1">📁 {task.project_name}</div>
                    )}
                    {task.description && (
                      <p className="text-gray-600 text-xs leading-tight mb-2 overflow-hidden line-clamp-1">{task.description}</p>
                    )}

                    <div className="flex flex-col gap-2 pt-2 border-t border-gray-200">
                      <div className="flex items-center gap-1.5">
                        <span className="w-[22px] h-[22px] rounded-full bg-gradient-primary text-white flex items-center justify-center text-[10px] font-semibold">
                          {task.assignee.split(' ').map(n => n[0]).join('')}
                        </span>
                        <span className="text-[13px] text-gray-600 font-medium">{task.assignee}</span>
                      </div>
                      
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <span className="text-[11px] font-bold text-gray-500 min-w-[110px]">Start date:</span>
                          <span className="text-xs text-gray-600">{task.start_date}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-gray-600">
                          <span className="text-[11px] font-bold text-gray-500 min-w-[110px]">Estimate End Date:</span>
                          <span className="text-xs text-gray-600">{task.end_date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-300 rounded-full overflow-hidden">
                          <div
                            className="h-full transition-all rounded"
                            style={{
                              width: `${task.progress}%`,
                              backgroundColor: column.color
                            }}
                          ></div>
                        </div>
                        <div className="text-[11px] text-gray-600 font-semibold min-w-[28px] text-right">{task.progress}%</div>
                      </div>
                    </div>
                  </div>
                ))}

                      {subColumnTasks.length === 0 && (
                        <div className="flex-1 flex flex-col justify-center items-center p-6 text-gray-400 text-center border-2 border-dashed border-gray-300 rounded-lg min-h-[150px]">
                          <p className="m-0 text-[13px]">No tasks</p>
                          <p className="m-0 text-xs mt-1.5 opacity-70">Drag here</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-gradient-primary p-4 rounded-lg text-center text-white">
        <div className="text-sm opacity-95">
          💡 Tip: Drag and drop cards between columns to update their status
        </div>
      </div>
    </div>
  );
};

export default KanbanBoard;
