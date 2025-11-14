import { useState, useEffect } from 'react';
import TaskManagement from './components/TaskManagement';
import GanttChart from './components/GanttChart';
import KanbanBoard from './components/KanbanBoard';
import CalendarView from './components/CalendarView';
import ProjectView from './components/ProjectView';
import { Task, TaskCreate, TaskUpdate, Project, ProjectCreate } from './types';

type ViewType = 'projects' | 'tasks' | 'gantt' | 'kanban' | 'calendar';

function App() {
  const [activeView, setActiveView] = useState<ViewType>('projects');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Use environment variable or get from window location
  // This will automatically use the correct IP when accessing from network
  const getApiUrl = (): string => {
    // If env variable is set, use it
    if (import.meta.env.VITE_API_URL) {
      return import.meta.env.VITE_API_URL as string;
    }
    // Otherwise, use the same host as the frontend but port 8000
    const hostname = window.location.hostname;
    return `http://${hostname}:8000`;
  };
  const API_URL = getApiUrl();

  useEffect(() => {
    fetchData();
  }, []);

  // Refetch data when switching to Gantt view
  useEffect(() => {
    if (activeView === 'gantt') {
      fetchData();
    }
  }, [activeView]);

  const fetchData = async (): Promise<void> => {
    try {
      // Add cache-busting timestamp to ensure fresh data
      const timestamp = new Date().getTime();
      const [tasksResponse, projectsResponse] = await Promise.all([
        fetch(`${API_URL}/api/tasks?_t=${timestamp}`, {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        }),
        fetch(`${API_URL}/api/projects?_t=${timestamp}`, {
          cache: 'no-cache',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        })
      ]);
      
      if (!tasksResponse.ok || !projectsResponse.ok) {
        throw new Error(`HTTP error! Tasks: ${tasksResponse.status}, Projects: ${projectsResponse.status}`);
      }
      
      const tasksData: Task[] = await tasksResponse.json();
      const projectsData: Project[] = await projectsResponse.json();
      
      setTasks(tasksData);
      setProjects(projectsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoading(false);
    }
  };

  const fetchTasks = async (): Promise<void> => {
    try {
      const response = await fetch(`${API_URL}/api/tasks`);
      const data: Task[] = await response.json();
      setTasks(data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const updateTask = async (taskId: number, updates: TaskUpdate): Promise<void> => {
    try {
      const response = await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const updatedTask: Task = await response.json();
      
      setTasks(prevTasks => 
        prevTasks.map(task => task.id === taskId ? updatedTask : task)
      );
      
      // Refetch both tasks and projects to ensure Projects view is updated
      await fetchData();
    } catch (error) {
      console.error('Error updating task:', error);
      alert('Failed to update task. Please try again.');
    }
  };

  const createTask = async (taskData: TaskCreate): Promise<void> => {
    try {
      await fetch(`${API_URL}/api/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(taskData),
      });
      // Refetch all data to ensure Projects view is updated
      await fetchData();
    } catch (error) {
      console.error('Error creating task:', error);
    }
  };

  const deleteTask = async (taskId: number): Promise<void> => {
    try {
      await fetch(`${API_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
      });
      // Refetch all data to ensure Projects view is updated
      await fetchData();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  const createProject = async (projectData: ProjectCreate): Promise<void> => {
    try {
      const response = await fetch(`${API_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const newProject = await response.json();
      
      // Refetch all data to ensure consistency
      await fetchData();
    } catch (error) {
      console.error('Error creating project:', error);
      alert('Failed to create project. Please try again.');
    }
  };

  const deleteProject = async (projectId: number): Promise<void> => {
    if (!confirm('Are you sure you want to delete this project? All tasks in this project will also be deleted.')) {
      return;
    }
    
    try {
      const response = await fetch(`${API_URL}/api/projects/${projectId}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      // Refetch all data to ensure consistency
      await fetchData();
    } catch (error) {
      console.error('Error deleting project:', error);
      alert('Failed to delete project. Please try again.');
    }
  };

  const updateProject = async (projectId: number, projectData: ProjectCreate): Promise<void> => {
    try {
      const response = await fetch(`${API_URL}/api/projects/${projectId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      // Refetch all data to ensure consistency
      await fetchData();
    } catch (error) {
      console.error('Error updating project:', error);
      alert('Failed to update project. Please try again.');
    }
  };

  if (loading) {
    return <div className="flex justify-center items-center h-screen text-2xl text-white">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white shadow-md px-8 py-1">
        <h1 className="text-gray-800 mb-1 text-xl font-bold">📊 Project Management App</h1>
        <nav className="flex gap-4 flex-wrap">
          <button
            className={`px-6 py-2 text-base cursor-pointer border-b-2 transition-all font-medium ${
              activeView === 'projects' 
                ? 'text-primary border-primary font-semibold' 
                : 'text-gray-600 border-transparent hover:text-primary hover:border-primary'
            }`}
            onClick={() => setActiveView('projects')}
          >
            📁 Projects
          </button>
          <button
            className={`px-6 py-2 text-base cursor-pointer border-b-2 transition-all font-medium ${
              activeView === 'tasks' 
                ? 'text-primary border-primary font-semibold' 
                : 'text-gray-600 border-transparent hover:text-primary hover:border-primary'
            }`}
            onClick={() => setActiveView('tasks')}
          >
            📝 Tasks
          </button>
          <button
            className={`px-6 py-2 text-base cursor-pointer border-b-2 transition-all font-medium ${
              activeView === 'gantt' 
                ? 'text-primary border-primary font-semibold' 
                : 'text-gray-600 border-transparent hover:text-primary hover:border-primary'
            }`}
            onClick={() => setActiveView('gantt')}
          >
            📊 Gantt
          </button>
          <button
            className={`px-6 py-2 text-base cursor-pointer border-b-2 transition-all font-medium ${
              activeView === 'kanban' 
                ? 'text-primary border-primary font-semibold' 
                : 'text-gray-600 border-transparent hover:text-primary hover:border-primary'
            }`}
            onClick={() => setActiveView('kanban')}
          >
            📋 Kanban
          </button>
          <button
            className={`px-6 py-2 text-base cursor-pointer border-b-2 transition-all font-medium ${
              activeView === 'calendar' 
                ? 'text-primary border-primary font-semibold' 
                : 'text-gray-600 border-transparent hover:text-primary hover:border-primary'
            }`}
            onClick={() => setActiveView('calendar')}
          >
            📅 Calendar
          </button>
        </nav>
      </header>

      <main className="flex-1 p-8 overflow-auto">
        {activeView === 'projects' && (
          <ProjectView projects={projects} />
        )}
        {activeView === 'tasks' && (
          <TaskManagement
            tasks={tasks}
            projects={projects}
            onUpdateTask={updateTask}
            onCreateTask={createTask}
            onDeleteTask={deleteTask}
            onCreateProject={createProject}
            onDeleteProject={deleteProject}
            onUpdateProject={updateProject}
          />
        )}
        {activeView === 'gantt' && (
          <GanttChart tasks={tasks} projects={projects} />
        )}
        {activeView === 'kanban' && (
          <KanbanBoard
            tasks={tasks}
            projects={projects}
            onUpdateTask={updateTask}
          />
        )}
        {activeView === 'calendar' && (
          <CalendarView tasks={tasks} projects={projects} />
        )}
      </main>
    </div>
  );
}

export default App;

