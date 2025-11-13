// Type definitions for the Project Management App

export type TaskStatus = 'in_progress' | 'done';

export type TaskComplexity = 'low' | 'medium' | 'high';

export interface Task {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  complexity: TaskComplexity;
  assignee: string;
  start_date: string;
  end_date: string;
  progress: number;
  dependencies: number[];
  project_id?: number;
  project_name?: string;
}

export type ProjectType = 'Budgetary' | 'EPC Bidding' | 'Awarded';

export interface Project {
  id: number;
  name: string;
  description: string;
  type: ProjectType;
  start_date: string;
  end_date: string;
  tasks: Task[];
}

export interface TaskCreate {
  title: string;
  description: string;
  status: TaskStatus;
  complexity: TaskComplexity;
  assignee: string;
  start_date: string;
  end_date: string;
  progress: number;
  dependencies: number[];
  project_id?: number;
  project_name?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  complexity?: TaskComplexity;
  assignee?: string;
  start_date?: string;
  end_date?: string;
  progress?: number;
  dependencies?: number[];
}

export interface ProjectCreate {
  name: string;
  description: string;
  type: ProjectType;
  start_date: string;
  end_date: string;
}

