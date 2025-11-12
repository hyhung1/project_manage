from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime, timedelta
from enum import Enum
import json
import os

app = FastAPI(title="Project Management API")

# CORS middleware to allow React frontend
# For network access, add your machine's IP address to allow_origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development. In production, specify exact origins.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Enums
class TaskStatus(str, Enum):
    IN_PROGRESS = "in_progress"
    DONE = "done"

class TaskComplexity(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"

# Pydantic Models
class Task(BaseModel):
    id: int
    title: str
    description: str
    status: TaskStatus
    complexity: TaskComplexity
    assignee: str
    start_date: str
    end_date: str
    progress: int  # 0-100
    dependencies: List[int] = []
    project_id: Optional[int] = None
    project_name: Optional[str] = None

class TaskCreate(BaseModel):
    title: str
    description: str
    status: TaskStatus
    complexity: TaskComplexity
    assignee: str
    start_date: str
    end_date: str
    progress: int = 0
    dependencies: List[int] = []
    project_id: Optional[int] = None
    project_name: Optional[str] = None

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    complexity: Optional[TaskComplexity] = None
    assignee: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    progress: Optional[int] = None
    dependencies: Optional[List[int]] = None

# Function to load sample data from JSON file
def load_sample_data():
    """Load tasks from sample_data.json file"""
    sample_data_path = os.path.join(os.path.dirname(__file__), 'sample_data.json')
    try:
        with open(sample_data_path, 'r') as f:
            data = json.load(f)
            # Check if data has the new structure with projects
            if isinstance(data, dict) and 'projects' in data:
                # Flatten tasks from all projects
                all_tasks = []
                for project in data['projects']:
                    for task in project.get('tasks', []):
                        # Add project_id and project_name to each task
                        task['project_id'] = project['id']
                        task['project_name'] = project['name']
                        all_tasks.append(task)
                return all_tasks
            # If it's the old format (flat list), return as is
            elif isinstance(data, list):
                return data
            else:
                print(f"Warning: Unexpected data format in {sample_data_path}. Starting with empty task list.")
                return []
    except FileNotFoundError:
        print(f"Warning: {sample_data_path} not found. Starting with empty task list.")
        return []
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON in {sample_data_path}. Starting with empty task list.")
        return []

# Function to load projects data
def load_projects_data():
    """Load projects from sample_data.json file"""
    sample_data_path = os.path.join(os.path.dirname(__file__), 'sample_data.json')
    try:
        with open(sample_data_path, 'r') as f:
            data = json.load(f)
            if isinstance(data, dict) and 'projects' in data:
                return data['projects']
            else:
                return []
    except (FileNotFoundError, json.JSONDecodeError):
        return []

# In-memory database - loaded from sample_data.json
tasks_db = load_sample_data()
projects_db = load_projects_data()

# Team members database
team_members = [
    {
        "id": 1,
        "name": "John Doe",
        "role": "Full Stack Developer",
        "email": "john.doe@example.com",
        "avatar": "JD",
        "active_tasks": 0
    },
    {
        "id": 2,
        "name": "Mike Brown",
        "role": "DevOps Engineer",
        "email": "mike.brown@example.com",
        "avatar": "MB",
        "active_tasks": 0
    }
]

# Update team members active task count
def update_team_workload():
    """Update active tasks count for each team member"""
    for member in team_members:
        member["active_tasks"] = len([t for t in tasks_db if t["assignee"] == member["name"] and t["status"] != "done"])

update_team_workload()

# API Endpoints
@app.get("/")
def read_root():
    return {"message": "Project Management API", "version": "1.0.0"}

@app.get("/api/tasks", response_model=List[Task])
def get_tasks(status: Optional[TaskStatus] = None):
    """Get all tasks or filter by status"""
    if status:
        return [task for task in tasks_db if task["status"] == status]
    return tasks_db

@app.get("/api/tasks/{task_id}", response_model=Task)
def get_task(task_id: int):
    """Get a specific task by ID"""
    task = next((task for task in tasks_db if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@app.post("/api/tasks", response_model=Task)
def create_task(task: TaskCreate):
    """Create a new task"""
    new_id = max([t["id"] for t in tasks_db]) + 1 if tasks_db else 1
    new_task = {
        "id": new_id,
        **task.dict()
    }
    tasks_db.append(new_task)
    return new_task

@app.put("/api/tasks/{task_id}", response_model=Task)
def update_task(task_id: int, task_update: TaskUpdate):
    """Update an existing task"""
    task = next((task for task in tasks_db if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = task_update.dict(exclude_unset=True)
    for key, value in update_data.items():
        task[key] = value
    
    return task

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    """Delete a task"""
    global tasks_db
    task = next((task for task in tasks_db if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    tasks_db = [t for t in tasks_db if t["id"] != task_id]
    return {"message": "Task deleted successfully"}

@app.get("/api/tasks/status/counts")
def get_status_counts():
    """Get count of tasks by status"""
    counts = {
        "in_progress": 0,
        "done": 0
    }
    for task in tasks_db:
        counts[task["status"]] += 1
    return counts

@app.get("/api/team")
def get_team_members():
    """Get all team members"""
    update_team_workload()
    return team_members

@app.get("/api/projects")
def get_projects():
    """Get all projects with their tasks"""
    return projects_db

@app.get("/api/statistics")
def get_statistics():
    """Get project statistics and analytics"""
    total = len(tasks_db)
    completed = len([t for t in tasks_db if t["status"] == "done"])
    in_progress = len([t for t in tasks_db if t["status"] == "in_progress"])
    
    avg_progress = sum(t["progress"] for t in tasks_db) / total if total > 0 else 0
    completion_rate = (completed / total * 100) if total > 0 else 0
    
    # Complexity breakdown
    complexity_breakdown = {
        "high": len([t for t in tasks_db if t["complexity"] == "high"]),
        "medium": len([t for t in tasks_db if t["complexity"] == "medium"]),
        "low": len([t for t in tasks_db if t["complexity"] == "low"])
    }
    
    return {
        "total_tasks": total,
        "completed": completed,
        "in_progress": in_progress,
        "avg_progress": round(avg_progress, 2),
        "completion_rate": round(completion_rate, 2),
        "complexity_breakdown": complexity_breakdown
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

