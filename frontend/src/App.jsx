import { useState, useEffect } from 'react';
import './App.css';
import TaskManagement from './components/TaskManagement';
import GanttChart from './components/GanttChart';
import KanbanBoard from './components/KanbanBoard';

function App() {
  const [activeView, setActiveView] = useState('tasks');
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // Use environment variable or get from window location
  // This will automatically use the correct IP when accessing from network
  const getApiUrl = () => {
    // If env variable is set, use it
    if (import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL;
    }
    // Otherwise, use the same host as the frontend but port 8000
    const hostname = window.location.hostname;
    return `http://${hostname}:8000`;
  };
  const API_URL = getApiUrl();

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/tasks`);
      const data = await response.json();
      setTasks(data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setLoading(false);
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      const updatedTask = await response.json();
      setTasks(tasks.map(task => task.id === taskId ? updatedTask : task));
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const createTask = async (taskData) => {
    try {
      const response = await fetch(`${API_URL}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });
      const newTask = await response.json();
      setTasks([...tasks, newTask]);
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
      });
      setTasks(tasks.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="App">
      <header className="app-header">
        <h1>📊 Project Management App</h1>
        <nav className="nav-tabs">
          <button
            className={activeView === 'tasks' ? 'active' : ''}
            onClick={() => setActiveView('tasks')}
          >
            📝 Task Management
          </button>
          <button
            className={activeView === 'gantt' ? 'active' : ''}
            onClick={() => setActiveView('gantt')}
          >
            📅 Gantt Chart
          </button>
          <button
            className={activeView === 'kanban' ? 'active' : ''}
            onClick={() => setActiveView('kanban')}
          >
            📋 Kanban Board
          </button>
        </nav>
      </header>

      <main className="app-content">
        {activeView === 'tasks' && (
          <TaskManagement
            tasks={tasks}
            onUpdateTask={updateTask}
            onCreateTask={createTask}
            onDeleteTask={deleteTask}
          />
        )}
        {activeView === 'gantt' && (
          <GanttChart tasks={tasks} />
        )}
        {activeView === 'kanban' && (
          <KanbanBoard
            tasks={tasks}
            onUpdateTask={updateTask}
          />
        )}
      </main>
    </div>
  );
}

export default App;

