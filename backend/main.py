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

class ProjectType(str, Enum):
    BUDGETARY = "Budgetary"
    EPC_BIDDING = "EPC Bidding"
    AWARDED = "Awarded"

class ProjectStatus(str, Enum):
    ON_GOING = "On-going"
    DONE = "Done"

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
    revision: str = "Rev0"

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
    revision: str = "Rev0"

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

class Project(BaseModel):
    id: int
    name: str
    description: str
    type: ProjectType
    status: ProjectStatus
    revision: str
    start_date: str
    end_date: str
    tasks: List[Task] = []

class ProjectCreate(BaseModel):
    name: str
    description: str
    type: ProjectType
    status: ProjectStatus = ProjectStatus.ON_GOING
    revision: str = "Rev0"
    start_date: str
    end_date: str

# Function to load sample data from JSON file
def load_sample_data():
    """Load tasks from sample_data.json file"""
    sample_data_path = os.path.join(os.path.dirname(__file__), 'sample_data.json')
    try:
        with open(sample_data_path, 'r') as f:
            data = json.load(f)
            # Check if data has the new structure with projects
            if isinstance(data, dict) and 'projects' in data:
                # Flatten tasks from all projects and assign globally unique IDs
                all_tasks = []
                global_id = 1
                for project in data['projects']:
                    for task in project.get('tasks', []):
                        # Assign globally unique ID (ignore the project-local ID in JSON)
                        task['id'] = global_id
                        global_id += 1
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

# Function to save data back to JSON file
def save_data_to_json():
    """Save current tasks and projects back to sample_data.json"""
    sample_data_path = os.path.join(os.path.dirname(__file__), 'sample_data.json')
    
    # Reconstruct the projects structure with their tasks
    projects_with_tasks = []
    for project in projects_db:
        project_copy = project.copy()
        # Get all tasks for this project
        project_tasks = [task for task in tasks_db if task.get('project_id') == project['id']]
        
        # Remove project_id and project_name from tasks, and renumber with project-local IDs
        clean_tasks = []
        local_id = 1
        for task in project_tasks:
            task_copy = task.copy()
            task_copy.pop('project_id', None)
            task_copy.pop('project_name', None)
            # Assign project-local ID for easier JSON editing
            task_copy['id'] = local_id
            local_id += 1
            clean_tasks.append(task_copy)
        project_copy['tasks'] = clean_tasks
        projects_with_tasks.append(project_copy)
    
    data = {
        "projects": projects_with_tasks
    }
    
    try:
        with open(sample_data_path, 'w') as f:
            json.dump(data, f, indent=2)
        return True
    except Exception as e:
        print(f"Error saving data to JSON: {e}")
        return False

# In-memory database - loaded from sample_data.json
tasks_db = load_sample_data()
projects_db = load_projects_data()

# Auto-fix tasks: Sync status and progress
def auto_fix_task_status():
    """Automatically sync status and progress for all tasks"""
    changed = False
    for task in tasks_db:
        progress = task.get("progress", 0)
        status = task.get("status", "in_progress")
        
        # If progress is 100% but status is not "done"
        if progress >= 100 and status != "done":
            task["status"] = "done"
            task["progress"] = 100
            changed = True
            print(f"Auto-fixed task '{task.get('title', 'Unknown')}' (ID: {task['id']}) - set status to 'done'")
        
        # If progress is less than 100% but status is "done"
        elif progress < 100 and status == "done":
            task["status"] = "in_progress"
            changed = True
            print(f"Auto-fixed task '{task.get('title', 'Unknown')}' (ID: {task['id']}) - set status to 'in_progress'")
    
    if changed:
        save_data_to_json()
        print("Auto-fix completed and saved to file")

# Run auto-fix on startup
auto_fix_task_status()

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
    # Keep using global unique ID for backend operations
    new_id = max([t["id"] for t in tasks_db]) + 1 if tasks_db else 1
    new_task = {
        "id": new_id,
        **task.model_dump()
    }
    
    # Auto-adjust status based on progress
    if new_task["progress"] >= 100:
        new_task["status"] = "done"
        new_task["progress"] = 100
    elif new_task["progress"] < 100 and new_task["status"] == "done":
        new_task["status"] = "in_progress"
    
    tasks_db.append(new_task)
    save_data_to_json()  # Persist to file
    return new_task

@app.put("/api/tasks/{task_id}", response_model=Task)
def update_task(task_id: int, task_update: TaskUpdate):
    """Update an existing task"""
    task = next((task for task in tasks_db if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    update_data = task_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        task[key] = value
    
    # Auto-adjust status based on progress
    if task.get("progress", 0) >= 100:
        task["status"] = "done"
        task["progress"] = 100
    elif task.get("progress", 0) < 100 and task.get("status") == "done":
        # If progress is reduced below 100, change status back to in_progress
        task["status"] = "in_progress"
    
    # If status is manually changed to "done", ensure progress is 100%
    if task.get("status") == "done":
        task["progress"] = 100
    
    save_data_to_json()  # Persist to file
    return task

@app.delete("/api/tasks/{task_id}")
def delete_task(task_id: int):
    """Delete a task"""
    global tasks_db
    task = next((task for task in tasks_db if task["id"] == task_id), None)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    tasks_db = [t for t in tasks_db if t["id"] != task_id]
    save_data_to_json()  # Persist to file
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
    # Build projects with fresh task data from tasks_db
    projects_with_fresh_tasks = []
    for project in projects_db:
        project_copy = project.copy()
        # Get all tasks for this project from tasks_db (which is always up-to-date)
        project_tasks = [task for task in tasks_db if task.get('project_id') == project['id']]
        project_copy['tasks'] = project_tasks
        projects_with_fresh_tasks.append(project_copy)
    return projects_with_fresh_tasks

@app.post("/api/projects", response_model=Project)
def create_project(project: ProjectCreate):
    """Create a new project"""
    new_id = max([p["id"] for p in projects_db]) + 1 if projects_db else 1
    new_project = {
        "id": new_id,
        **project.model_dump(),
        "tasks": []
    }
    projects_db.append(new_project)
    save_data_to_json()  # Persist to file
    return new_project

@app.put("/api/projects/{project_id}", response_model=Project)
def update_project(project_id: int, project_update: ProjectCreate):
    """Update an existing project"""
    project = next((p for p in projects_db if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Update project fields
    update_data = project_update.model_dump()
    for key, value in update_data.items():
        if key != "tasks":  # Don't overwrite tasks
            project[key] = value
    
    # Update project_name in all tasks that belong to this project
    for task in tasks_db:
        if task.get("project_id") == project_id:
            task["project_name"] = project["name"]
    
    save_data_to_json()  # Persist to file
    
    # Return project with fresh tasks
    project_copy = project.copy()
    project_tasks = [task for task in tasks_db if task.get('project_id') == project_id]
    project_copy['tasks'] = project_tasks
    return project_copy

@app.delete("/api/projects/{project_id}")
def delete_project(project_id: int):
    """Delete a project and all its tasks"""
    global projects_db, tasks_db
    
    project = next((p for p in projects_db if p["id"] == project_id), None)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Remove all tasks associated with this project
    tasks_db = [t for t in tasks_db if t.get("project_id") != project_id]
    
    # Remove the project
    projects_db = [p for p in projects_db if p["id"] != project_id]
    
    save_data_to_json()  # Persist to file
    return {"message": f"Project '{project['name']}' and all its tasks deleted successfully"}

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

