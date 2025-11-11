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
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    REVIEW = "review"
    DONE = "done"

class TaskPriority(str, Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    URGENT = "urgent"

# Pydantic Models
class Task(BaseModel):
    id: int
    title: str
    description: str
    status: TaskStatus
    priority: TaskPriority
    assignee: str
    start_date: str
    end_date: str
    progress: int  # 0-100
    dependencies: List[int] = []

class TaskCreate(BaseModel):
    title: str
    description: str
    status: TaskStatus
    priority: TaskPriority
    assignee: str
    start_date: str
    end_date: str
    progress: int = 0
    dependencies: List[int] = []

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[TaskStatus] = None
    priority: Optional[TaskPriority] = None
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
            return json.load(f)
    except FileNotFoundError:
        print(f"Warning: {sample_data_path} not found. Starting with empty task list.")
        return []
    except json.JSONDecodeError:
        print(f"Error: Invalid JSON in {sample_data_path}. Starting with empty task list.")
        return []

# In-memory database - loaded from sample_data.json
tasks_db = load_sample_data()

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
        "todo": 0,
        "in_progress": 0,
        "review": 0,
        "done": 0
    }
    for task in tasks_db:
        counts[task["status"]] += 1
    return counts

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

