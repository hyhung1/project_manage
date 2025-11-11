# Project Management App 📊

A modern, feature-rich project management application built with React (Frontend) and FastAPI (Backend).

## Features

### 1. 📝 Task Management
- View all tasks in a detailed table format
- Create, edit, and delete tasks
- Filter tasks by status (To Do, In Progress, Review, Done)
- Sort tasks by ID, priority, or progress
- Track task details including:
  - Title and description
  - Status and priority
  - Assignee
  - Start and end dates
  - Progress percentage
  - Task dependencies
- Real-time summary statistics

### 2. 📅 Gantt Chart
- Visual timeline view of all tasks
- Color-coded by priority (Urgent, High, Medium, Low)
- Shows task duration and progress
- Displays task dependencies
- Weekend highlighting
- Interactive tooltips
- Project timeline overview

### 3. 📋 Kanban Board
- Drag-and-drop interface
- Four columns: To Do, In Progress, Review, Done
- Visual task cards with:
  - Priority indicators
  - Assignee avatars
  - Progress bars
  - Date information
  - Dependencies
- Real-time status updates

## Technology Stack

### Backend
- **FastAPI**: Modern, fast Python web framework
- **Pydantic**: Data validation using Python type annotations
- **Uvicorn**: ASGI server for running FastAPI

### Frontend
- **React**: UI library for building interactive interfaces
- **Vite**: Next-generation frontend build tool
- **CSS3**: Modern styling with gradients and animations

## Project Structure

```
proposal_management/
├── backend/
│   ├── main.py              # FastAPI application with API endpoints
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── TaskManagement.jsx
│   │   │   ├── TaskManagement.css
│   │   │   ├── GanttChart.jsx
│   │   │   ├── GanttChart.css
│   │   │   ├── KanbanBoard.jsx
│   │   │   └── KanbanBoard.css
│   │   ├── App.jsx
│   │   ├── App.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Installation & Setup

### Prerequisites
- Python 3.8 or higher
- Node.js 16 or higher
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment (optional but recommended):
```bash
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the FastAPI server:
```bash
python main.py
```

The backend will start at `http://localhost:8000`

You can access the interactive API documentation at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### Frontend Setup

1. Open a new terminal and navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The frontend will start at `http://localhost:3000`

## Usage

1. **Start the Backend**: Run the FastAPI server first (port 8000)
2. **Start the Frontend**: Run the React development server (port 3000)
3. **Open Browser**: Navigate to `http://localhost:3000`
4. **Switch Views**: Use the navigation tabs to switch between Task Management, Gantt Chart, and Kanban Board

## Sample Data

The application comes pre-loaded with 10 sample tasks representing a typical software development project:

- Project Setup (Completed)
- Database Design (Completed)
- API Development (In Progress)
- Frontend UI Components (In Progress)
- Authentication System (Review)
- Testing (To Do)
- Documentation (To Do)
- Deployment Setup (To Do)
- Performance Optimization (To Do)
- User Feedback Integration (To Do)

## API Endpoints

### Tasks
- `GET /api/tasks` - Get all tasks (with optional status filter)
- `GET /api/tasks/{task_id}` - Get a specific task
- `POST /api/tasks` - Create a new task
- `PUT /api/tasks/{task_id}` - Update a task
- `DELETE /api/tasks/{task_id}` - Delete a task
- `GET /api/tasks/status/counts` - Get task counts by status

### Request/Response Examples

**Create Task:**
```json
POST /api/tasks
{
  "title": "New Feature",
  "description": "Implement new feature",
  "status": "todo",
  "priority": "high",
  "assignee": "John Doe",
  "start_date": "2024-11-15",
  "end_date": "2024-11-20",
  "progress": 0,
  "dependencies": []
}
```

**Update Task:**
```json
PUT /api/tasks/1
{
  "status": "in_progress",
  "progress": 50
}
```

## Features in Detail

### Task Management
- **Filtering**: Filter tasks by status to focus on specific work stages
- **Sorting**: Sort by ID, priority, or progress to organize your view
- **CRUD Operations**: Full create, read, update, and delete functionality
- **Progress Tracking**: Visual progress bars showing completion percentage
- **Modal Forms**: Clean, user-friendly forms for creating and editing tasks

### Gantt Chart
- **Timeline View**: See your entire project timeline at a glance
- **Visual Dependencies**: Understand task relationships
- **Progress Visualization**: See completion status within timeline bars
- **Date Navigation**: Easily identify start and end dates
- **Weekend Highlighting**: Distinguish work days from weekends

### Kanban Board
- **Drag & Drop**: Intuitive task movement between columns
- **Status Workflow**: Clear visualization of task progression
- **Card Details**: Comprehensive information on each task card
- **Avatar System**: Visual assignee identification
- **Empty States**: Clear indicators when columns are empty

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Development

### Build for Production

**Frontend:**
```bash
cd frontend
npm run build
```

The production build will be in the `frontend/dist` directory.

**Backend:**
The FastAPI backend is production-ready. For deployment, consider using:
- Gunicorn with Uvicorn workers
- Docker containers
- Cloud platforms (AWS, GCP, Azure)

## Future Enhancements

Potential features to add:
- User authentication and authorization
- Real-time collaboration with WebSockets
- File attachments for tasks
- Comments and activity logs
- Email notifications
- Calendar integration
- Export to PDF/Excel
- Dark mode
- Mobile responsive design improvements
- Team management
- Project templates

## Troubleshooting

### Backend Issues
- **Port already in use**: Change the port in `main.py` (line at bottom: `uvicorn.run(app, host="0.0.0.0", port=8000)`)
- **Module not found**: Ensure virtual environment is activated and dependencies are installed

### Frontend Issues
- **Port 3000 already in use**: Change the port in `vite.config.js`
- **API connection failed**: Ensure backend is running on port 8000
- **npm install errors**: Try deleting `node_modules` and `package-lock.json`, then run `npm install` again

## License

MIT License - feel free to use this project for learning or as a base for your own applications.

## Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

---

**Happy Project Managing! 🚀**

