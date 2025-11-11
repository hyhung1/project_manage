// Type definitions for the Project Management App

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  start_date: string;
  end_date: string;
  progress: number;
  dependencies: number[];
}

export interface TaskCreate {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  start_date: string;
  end_date: string;
  progress: number;
  dependencies: number[];
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  assignee?: string;
  start_date?: string;
  end_date?: string;
  progress?: number;
  dependencies?: number[];
}

