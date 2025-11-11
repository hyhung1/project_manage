import { useMemo } from 'react';
import './Dashboard.css';
import { Task, TaskStatus, TaskPriority } from '../types';

interface DashboardProps {
  tasks: Task[];
}

const Dashboard = ({ tasks }: DashboardProps) => {
  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const todo = tasks.filter(t => t.status === 'todo').length;
    const review = tasks.filter(t => t.status === 'review').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const avgProgress = total > 0 ? Math.round(tasks.reduce((sum, t) => sum + t.progress, 0) / total) : 0;
    
    // Urgent tasks
    const urgent = tasks.filter(t => t.priority === 'urgent' && t.status !== 'done').length;
    
    // Overdue tasks (simplified - comparing end_date with today)
    const today = new Date().toISOString().split('T')[0];
    const overdue = tasks.filter(t => t.end_date < today && t.status !== 'done').length;
    
    // Priority breakdown
    const priorityBreakdown: Record<TaskPriority, number> = {
      urgent: tasks.filter(t => t.priority === 'urgent').length,
      high: tasks.filter(t => t.priority === 'high').length,
      medium: tasks.filter(t => t.priority === 'medium').length,
      low: tasks.filter(t => t.priority === 'low').length,
    };
    
    // Team workload
    const teamWorkload: Record<string, number> = {};
    tasks.forEach(task => {
      teamWorkload[task.assignee] = (teamWorkload[task.assignee] || 0) + 1;
    });
    
    // Recent activity (tasks updated recently or high progress)
    const recentTasks = [...tasks]
      .filter(t => t.progress > 0)
      .sort((a, b) => b.progress - a.progress)
      .slice(0, 5);
    
    // Upcoming deadlines (next 7 days)
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    const nextWeekStr = nextWeek.toISOString().split('T')[0];
    const upcomingDeadlines = tasks
      .filter(t => t.end_date >= today && t.end_date <= nextWeekStr && t.status !== 'done')
      .sort((a, b) => a.end_date.localeCompare(b.end_date));
    
    return {
      total, completed, inProgress, todo, review, completionRate, avgProgress,
      urgent, overdue, priorityBreakdown, teamWorkload, recentTasks, upcomingDeadlines
    };
  }, [tasks]);

  const getStatusColor = (status: TaskStatus): string => {
    const colors: Record<TaskStatus, string> = {
      todo: '#9e9e9e',
      in_progress: '#2196f3',
      review: '#ff9800',
      done: '#4caf50'
    };
    return colors[status];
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

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2>📊 Project Dashboard</h2>
        <p className="dashboard-subtitle">Real-time overview of your project</p>
      </div>

      {/* Key Metrics */}
      <div className="metrics-grid">
        <div className="metric-card primary">
          <div className="metric-icon">📋</div>
          <div className="metric-content">
            <h3>Total Tasks</h3>
            <div className="metric-value">{stats.total}</div>
            <div className="metric-label">All tasks in project</div>
          </div>
        </div>

        <div className="metric-card success">
          <div className="metric-icon">✅</div>
          <div className="metric-content">
            <h3>Completed</h3>
            <div className="metric-value">{stats.completed}</div>
            <div className="metric-label">{stats.completionRate}% completion rate</div>
          </div>
        </div>

        <div className="metric-card info">
          <div className="metric-icon">⚡</div>
          <div className="metric-content">
            <h3>In Progress</h3>
            <div className="metric-value">{stats.inProgress}</div>
            <div className="metric-label">{stats.avgProgress}% avg progress</div>
          </div>
        </div>

        <div className="metric-card warning">
          <div className="metric-icon">🔥</div>
          <div className="metric-content">
            <h3>Urgent</h3>
            <div className="metric-value">{stats.urgent}</div>
            <div className="metric-label">Requires attention</div>
          </div>
        </div>

        {stats.overdue > 0 && (
          <div className="metric-card danger">
            <div className="metric-icon">⚠️</div>
            <div className="metric-content">
              <h3>Overdue</h3>
              <div className="metric-value">{stats.overdue}</div>
              <div className="metric-label">Past deadline</div>
            </div>
          </div>
        )}
      </div>

      <div className="dashboard-content">
        {/* Status Distribution */}
        <div className="dashboard-card status-distribution">
          <h3>📊 Status Distribution</h3>
          <div className="status-chart">
            <div className="status-bar-container">
              <div 
                className="status-bar" 
                style={{ 
                  width: `${(stats.todo / stats.total) * 100}%`,
                  backgroundColor: '#9e9e9e'
                }}
                title={`To Do: ${stats.todo}`}
              ></div>
              <div 
                className="status-bar" 
                style={{ 
                  width: `${(stats.inProgress / stats.total) * 100}%`,
                  backgroundColor: '#2196f3'
                }}
                title={`In Progress: ${stats.inProgress}`}
              ></div>
              <div 
                className="status-bar" 
                style={{ 
                  width: `${(stats.review / stats.total) * 100}%`,
                  backgroundColor: '#ff9800'
                }}
                title={`Review: ${stats.review}`}
              ></div>
              <div 
                className="status-bar" 
                style={{ 
                  width: `${(stats.completed / stats.total) * 100}%`,
                  backgroundColor: '#4caf50'
                }}
                title={`Done: ${stats.completed}`}
              ></div>
            </div>
            <div className="status-legend">
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: '#9e9e9e' }}></span>
                <span>To Do ({stats.todo})</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: '#2196f3' }}></span>
                <span>In Progress ({stats.inProgress})</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: '#ff9800' }}></span>
                <span>Review ({stats.review})</span>
              </div>
              <div className="legend-item">
                <span className="legend-dot" style={{ backgroundColor: '#4caf50' }}></span>
                <span>Done ({stats.completed})</span>
              </div>
            </div>
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="dashboard-card priority-breakdown">
          <h3>🎯 Priority Breakdown</h3>
          <div className="priority-bars">
            {(Object.entries(stats.priorityBreakdown) as [TaskPriority, number][]).map(([priority, count]) => (
              <div key={priority} className="priority-bar-item">
                <div className="priority-label">
                  <span>{priority.charAt(0).toUpperCase() + priority.slice(1)}</span>
                  <span className="priority-count">{count}</span>
                </div>
                <div className="priority-bar-bg">
                  <div 
                    className="priority-bar-fill" 
                    style={{ 
                      width: `${(count / stats.total) * 100}%`,
                      backgroundColor: getPriorityColor(priority)
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Team Workload */}
        <div className="dashboard-card team-workload">
          <h3>👥 Team Workload</h3>
          <div className="workload-list">
            {Object.entries(stats.teamWorkload)
              .sort(([, a], [, b]) => b - a)
              .map(([member, count]) => (
                <div key={member} className="workload-item">
                  <div className="member-avatar">
                    {member.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="member-info">
                    <div className="member-name">{member}</div>
                    <div className="member-tasks">{count} tasks assigned</div>
                  </div>
                  <div className="workload-bar-container">
                    <div 
                      className="workload-bar" 
                      style={{ width: `${(count / stats.total) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="dashboard-card upcoming-deadlines">
          <h3>📅 Upcoming Deadlines</h3>
          {stats.upcomingDeadlines.length > 0 ? (
            <div className="deadline-list">
              {stats.upcomingDeadlines.map(task => (
                <div key={task.id} className="deadline-item">
                  <div className="deadline-date">
                    <div className="date-day">{new Date(task.end_date).getDate()}</div>
                    <div className="date-month">
                      {new Date(task.end_date).toLocaleDateString('en-US', { month: 'short' })}
                    </div>
                  </div>
                  <div className="deadline-info">
                    <div className="deadline-title">{task.title}</div>
                    <div className="deadline-meta">
                      <span 
                        className="deadline-priority" 
                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                      >
                        {task.priority}
                      </span>
                      <span className="deadline-assignee">{task.assignee}</span>
                    </div>
                  </div>
                  <div className="deadline-progress">
                    <div className="progress-ring">{task.progress}%</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>🎉 No upcoming deadlines in the next 7 days!</p>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="dashboard-card recent-activity">
          <h3>🔄 Recent Activity</h3>
          {stats.recentTasks.length > 0 ? (
            <div className="activity-list">
              {stats.recentTasks.map(task => (
                <div key={task.id} className="activity-item">
                  <div 
                    className="activity-status" 
                    style={{ backgroundColor: getStatusColor(task.status) }}
                  ></div>
                  <div className="activity-content">
                    <div className="activity-title">{task.title}</div>
                    <div className="activity-meta">
                      <span>{task.assignee}</span>
                      <span>•</span>
                      <span>{task.progress}% complete</span>
                    </div>
                  </div>
                  <div className="activity-progress">
                    <div className="mini-progress-bar">
                      <div 
                        className="mini-progress-fill" 
                        style={{ width: `${task.progress}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No recent activity</p>
            </div>
          )}
        </div>

        {/* Overall Progress */}
        <div className="dashboard-card overall-progress">
          <h3>📈 Overall Project Progress</h3>
          <div className="circular-progress">
            <svg className="progress-circle" viewBox="0 0 200 200">
              <circle
                className="progress-circle-bg"
                cx="100"
                cy="100"
                r="85"
                fill="none"
                stroke="#e0e0e0"
                strokeWidth="15"
              />
              <circle
                className="progress-circle-fill"
                cx="100"
                cy="100"
                r="85"
                fill="none"
                stroke="url(#gradient)"
                strokeWidth="15"
                strokeDasharray={`${stats.avgProgress * 5.34} 534`}
                strokeLinecap="round"
                transform="rotate(-90 100 100)"
              />
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#667eea" />
                  <stop offset="100%" stopColor="#764ba2" />
                </linearGradient>
              </defs>
              <text x="100" y="95" textAnchor="middle" className="progress-text-large">
                {stats.avgProgress}%
              </text>
              <text x="100" y="115" textAnchor="middle" className="progress-text-small">
                Complete
              </text>
            </svg>
          </div>
          <div className="progress-stats">
            <div className="progress-stat">
              <span className="stat-value">{stats.completed}/{stats.total}</span>
              <span className="stat-label">Tasks Completed</span>
            </div>
            <div className="progress-stat">
              <span className="stat-value">{stats.inProgress}</span>
              <span className="stat-label">In Progress</span>
            </div>
            <div className="progress-stat">
              <span className="stat-value">{stats.todo}</span>
              <span className="stat-label">To Do</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

