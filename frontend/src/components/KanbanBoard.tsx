import { useState } from 'react';
import './KanbanBoard.css';
import { Task, TaskStatus, TaskPriority, TaskUpdate } from '../types';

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
    { id: 'todo', title: 'To Do', color: '#9e9e9e' },
    { id: 'in_progress', title: 'In Progress', color: '#2196f3' },
    { id: 'review', title: 'Review', color: '#ff9800' },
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

  const getPriorityColor = (priority: TaskPriority): string => {
    const colors: Record<TaskPriority, string> = {
      low: '#4caf50',
      medium: '#ff9800',
      high: '#ff5722',
      urgent: '#f44336'
    };
    return colors[priority];
  };

  const getTasksByStatus = (status: TaskStatus): Task[] => {
    return tasks.filter(task => task.status === status);
  };

  const getPriorityIcon = (priority: TaskPriority): string => {
    const icons: Record<TaskPriority, string> = {
      urgent: '🔥',
      high: '⚠️',
      medium: '📌',
      low: '📋'
    };
    return icons[priority];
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
          return (
            <div
              key={column.id}
              className="kanban-column"
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, column.id)}
            >
              <div className="column-header" style={{ borderTopColor: column.color }}>
                <h3>{column.title}</h3>
                <span className="task-count">{columnTasks.length}</span>
              </div>

              <div className="column-content">
                {columnTasks.map(task => (
                  <div
                    key={task.id}
                    className="kanban-card"
                    draggable
                    onDragStart={(e) => handleDragStart(e, task)}
                  >
                    <div className="card-header">
                      <span className="card-id">#{task.id}</span>
                      <span
                        className="card-priority"
                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                        title={`Priority: ${task.priority}`}
                      >
                        {getPriorityIcon(task.priority)}
                      </span>
                    </div>

                    <h4 className="card-title">{task.title}</h4>
                    <p className="card-description">{task.description}</p>

                    <div className="card-details">
                      <div className="card-assignee">
                        <span className="assignee-avatar">
                          {task.assignee.split(' ').map(n => n[0]).join('')}
                        </span>
                        <span className="assignee-name">{task.assignee}</span>
                      </div>
                      
                      <div className="card-dates">
                        <div className="date-item">
                          <span className="date-label">📅</span>
                          <span className="date-value">{task.start_date}</span>
                        </div>
                        <div className="date-item">
                          <span className="date-label">🏁</span>
                          <span className="date-value">{task.end_date}</span>
                        </div>
                      </div>

                      <div className="card-progress">
                        <div className="progress-label">Progress: {task.progress}%</div>
                        <div className="progress-bar-container">
                          <div
                            className="progress-bar-fill"
                            style={{
                              width: `${task.progress}%`,
                              backgroundColor: column.color
                            }}
                          ></div>
                        </div>
                      </div>

                      {task.dependencies && task.dependencies.length > 0 && (
                        <div className="card-dependencies">
                          <span className="dependencies-label">🔗 Dependencies:</span>
                          <div className="dependencies-list">
                            {task.dependencies.map(depId => {
                              const depTask = tasks.find(t => t.id === depId);
                              return (
                                <span key={depId} className="dependency-tag" title={depTask?.title}>
                                  #{depId}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {columnTasks.length === 0 && (
                  <div className="empty-column">
                    <p>No tasks in this column</p>
                    <p className="empty-hint">Drag tasks here</p>
                  </div>
                )}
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

