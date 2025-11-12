import { useState } from 'react';
import './KanbanBoard.css';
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

  // Split tasks into multiple columns (2 columns per status)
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
    <div className="kanban-board">
      <div className="kanban-header">
        <h2>Kanban Board</h2>
        <div className="kanban-stats">
          <div className="stat-item">
            <span className="stat-label">Total Tasks:</span>
            <span className="stat-value">{tasks.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Avg Progress:</span>
            <span className="stat-value">
              {tasks.length > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / tasks.length) : 0}%
            </span>
          </div>
        </div>
      </div>

      <div className="kanban-columns">
        {columns.map(column => {
          const columnTasks = getTasksByStatus(column.id);
          const splitColumns = splitTasksIntoColumns(columnTasks, 3);
          
          return (
            <div key={column.id} className="kanban-column-group">
              <div className="group-header" style={{ borderTopColor: column.color }}>
                <h3>{column.title}</h3>
                <span className="task-count">{columnTasks.length}</span>
              </div>
              
              <div className="group-columns">
                {splitColumns.map((subColumnTasks, subIndex) => (
                  <div
                    key={`${column.id}-${subIndex}`}
                    className="kanban-column"
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, column.id)}
                  >
                    <div className="column-content">
                      {subColumnTasks.map(task => (
                  <div
                    key={task.id}
                    className="kanban-card"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task)}
                  >
                    <div className="card-title-row">
                      <h4 className="card-title">{task.title}</h4>
                      <span
                        className="card-complexity"
                        style={{ backgroundColor: getComplexityColor(task.complexity) }}
                        title={`Complexity: ${task.complexity}`}
                      >
                        {getComplexityIcon(task.complexity)}
                      </span>
                    </div>
                    {task.project_name && (
                      <div className="card-project">📁 {task.project_name}</div>
                    )}
                    {task.description && (
                      <p className="card-description">{task.description}</p>
                    )}

                    <div className="card-details">
                      <div className="card-assignee">
                        <span className="assignee-avatar">
                          {task.assignee.split(' ').map(n => n[0]).join('')}
                        </span>
                        <span className="assignee-name">{task.assignee}</span>
                      </div>
                      
                      <div className="card-dates">
                        <div className="date-item">
                          <span className="date-label">Start date:</span>
                          <span className="date-value">{task.start_date}</span>
                        </div>
                        <div className="date-item">
                          <span className="date-label">Estimate End Date:</span>
                          <span className="date-value">{task.end_date}</span>
                        </div>
                      </div>

                      <div className="card-progress">
                        <div className="progress-bar-container">
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${task.progress}%`,
                              backgroundColor: column.color
                            }}
                          ></div>
                        </div>
                        <div className="progress-label">{task.progress}%</div>
                      </div>
                    </div>
                  </div>
                ))}

                      {subColumnTasks.length === 0 && (
                        <div className="empty-column">
                          <p>No tasks</p>
                          <p className="empty-hint">Drag here</p>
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

      <div className="kanban-footer">
        <div className="footer-note">
          💡 Tip: Drag and drop cards between columns to update their status
        </div>
      </div>
    </div>
  );
};

export default KanbanBoard;

