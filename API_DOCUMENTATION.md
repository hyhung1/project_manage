# API Documentation 📚

Complete API reference for the Project Management Backend.

## Base URL
```
http://localhost:8000
```

## Interactive Documentation
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

---

## Endpoints

### 1. Root Endpoint

#### GET `/`
Get API information.

**Response:**
```json
{
  "message": "Project Management API",
  "version": "1.0.0"
}
```

---

### 2. Get All Tasks

#### GET `/api/tasks`
Retrieve all tasks with optional status filtering.

**Query Parameters:**
- `status` (optional): Filter by status
  - Values: `todo`, `in_progress`, `review`, `done`

**Example Request:**
```bash
# Get all tasks
curl http://localhost:8000/api/tasks

# Get only tasks in progress
curl http://localhost:8000/api/tasks?status=in_progress
```

**Response:**
```json
[
  {
    "id": 1,
    "title": "Project Setup",
    "description": "Initialize project repository",
    "status": "done",
    "priority": "high",
    "assignee": "John Doe",
    "start_date": "2024-11-01",
    "end_date": "2024-11-05",
    "progress": 100,
    "dependencies": []
  },
  // ... more tasks
]
```

---

### 3. Get Single Task

#### GET `/api/tasks/{task_id}`
Retrieve a specific task by ID.

**Path Parameters:**
- `task_id` (required): Integer ID of the task

**Example Request:**
```bash
curl http://localhost:8000/api/tasks/1
```

**Response:**
```json
{
  "id": 1,
  "title": "Project Setup",
  "description": "Initialize project repository",
  "status": "done",
  "priority": "high",
  "assignee": "John Doe",
  "start_date": "2024-11-01",
  "end_date": "2024-11-05",
  "progress": 100,
  "dependencies": []
}
```

**Error Response (404):**
```json
{
  "detail": "Task not found"
}
```

---

### 4. Create Task

#### POST `/api/tasks`
Create a new task.

**Request Body:**
```json
{
  "title": "New Feature",
  "description": "Implement new feature description",
  "status": "todo",
  "priority": "medium",
  "assignee": "Jane Smith",
  "start_date": "2024-11-15",
  "end_date": "2024-11-20",
  "progress": 0,
  "dependencies": [1, 2]
}
```

**Field Descriptions:**
- `title` (string, required): Task title
- `description` (string, required): Task description
- `status` (string, required): One of `todo`, `in_progress`, `review`, `done`
- `priority` (string, required): One of `low`, `medium`, `high`, `urgent`
- `assignee` (string, required): Person assigned to the task
- `start_date` (string, required): Start date in YYYY-MM-DD format
- `end_date` (string, required): End date in YYYY-MM-DD format
- `progress` (integer, optional): Progress percentage (0-100), default: 0
- `dependencies` (array, optional): Array of task IDs this task depends on, default: []

**Example Request:**
```bash
curl -X POST http://localhost:8000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "New Feature",
    "description": "Implement new feature",
    "status": "todo",
    "priority": "medium",
    "assignee": "Jane Smith",
    "start_date": "2024-11-15",
    "end_date": "2024-11-20",
    "progress": 0,
    "dependencies": []
  }'
```

**Response:**
```json
{
  "id": 11,
  "title": "New Feature",
  "description": "Implement new feature",
  "status": "todo",
  "priority": "medium",
  "assignee": "Jane Smith",
  "start_date": "2024-11-15",
  "end_date": "2024-11-20",
  "progress": 0,
  "dependencies": []
}
```

---

### 5. Update Task

#### PUT `/api/tasks/{task_id}`
Update an existing task. Only provide fields you want to update.

**Path Parameters:**
- `task_id` (required): Integer ID of the task to update

**Request Body (all fields optional):**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "status": "in_progress",
  "priority": "high",
  "assignee": "New Assignee",
  "start_date": "2024-11-16",
  "end_date": "2024-11-21",
  "progress": 50,
  "dependencies": [1, 3]
}
```

**Example Request (Update only status and progress):**
```bash
curl -X PUT http://localhost:8000/api/tasks/3 \
  -H "Content-Type: application/json" \
  -d '{
    "status": "in_progress",
    "progress": 75
  }'
```

**Response:**
```json
{
  "id": 3,
  "title": "API Development",
  "description": "Develop RESTful API endpoints",
  "status": "in_progress",
  "priority": "high",
  "assignee": "John Doe",
  "start_date": "2024-11-06",
  "end_date": "2024-11-15",
  "progress": 75,
  "dependencies": [2]
}
```

**Error Response (404):**
```json
{
  "detail": "Task not found"
}
```

---

### 6. Delete Task

#### DELETE `/api/tasks/{task_id}`
Delete a task.

**Path Parameters:**
- `task_id` (required): Integer ID of the task to delete

**Example Request:**
```bash
curl -X DELETE http://localhost:8000/api/tasks/11
```

**Response:**
```json
{
  "message": "Task deleted successfully"
}
```

**Error Response (404):**
```json
{
  "detail": "Task not found"
}
```

---

### 7. Get Status Counts

#### GET `/api/tasks/status/counts`
Get the count of tasks grouped by status.

**Example Request:**
```bash
curl http://localhost:8000/api/tasks/status/counts
```

**Response:**
```json
{
  "todo": 5,
  "in_progress": 2,
  "review": 1,
  "done": 2
}
```

---

## Data Models

### Task
```typescript
{
  id: number;              // Auto-generated unique identifier
  title: string;           // Task title
  description: string;     // Detailed description
  status: TaskStatus;      // Current status
  priority: TaskPriority;  // Priority level
  assignee: string;        // Assigned person
  start_date: string;      // Start date (YYYY-MM-DD)
  end_date: string;        // End date (YYYY-MM-DD)
  progress: number;        // Completion percentage (0-100)
  dependencies: number[];  // Array of task IDs
}
```

### TaskStatus (Enum)
- `todo`: Task not started
- `in_progress`: Task currently being worked on
- `review`: Task completed, awaiting review
- `done`: Task fully completed

### TaskPriority (Enum)
- `low`: Low priority
- `medium`: Medium priority
- `high`: High priority
- `urgent`: Urgent priority

---

## Error Handling

All endpoints return standard HTTP status codes:

- **200 OK**: Successful request
- **404 Not Found**: Resource not found
- **422 Unprocessable Entity**: Validation error

Error responses follow this format:
```json
{
  "detail": "Error message here"
}
```

---

## CORS Configuration

The API allows cross-origin requests from:
- `http://localhost:3000`
- `http://localhost:5173`

All HTTP methods and headers are allowed for these origins.

---

## Rate Limiting

Currently, there are no rate limits on the API. For production use, consider implementing rate limiting.

---

## Authentication

The current version does not implement authentication. All endpoints are publicly accessible. For production use, implement proper authentication and authorization.

---

## Sample Data

The API comes pre-loaded with 10 sample tasks representing a typical software development project lifecycle.

---

## Testing the API

### Using curl
```bash
# Get all tasks
curl http://localhost:8000/api/tasks

# Create a task
curl -X POST http://localhost:8000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"Test","description":"Test task","status":"todo","priority":"low","assignee":"Tester","start_date":"2024-11-15","end_date":"2024-11-16","progress":0}'

# Update a task
curl -X PUT http://localhost:8000/api/tasks/1 \
  -H "Content-Type: application/json" \
  -d '{"progress":100,"status":"done"}'

# Delete a task
curl -X DELETE http://localhost:8000/api/tasks/1
```

### Using Swagger UI
Navigate to http://localhost:8000/docs for an interactive API explorer where you can test all endpoints directly in your browser.

---

## Notes

- All dates should be in ISO format (YYYY-MM-DD)
- Progress must be between 0 and 100
- Dependencies should reference valid task IDs
- Task IDs are auto-generated and start from 1

---

For more information, visit the [README](README.md) or check out the interactive documentation at http://localhost:8000/docs

