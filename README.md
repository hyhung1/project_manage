# 📊 Project Management Application

A full-stack project management application with multiple visualization views including Projects overview, Task management, Gantt charts, Kanban boards, and Calendar views. Built with FastAPI backend and React TypeScript frontend.

## ✨ Features

### Project Management
- **Create, edit, and delete projects** with different types (Budgetary, EPC Bidding, Awarded)
- **Project overview** with statistics and progress tracking
- **Project grouping** to organize related tasks
- **Date range management** for project timelines

### Task Management
- **Comprehensive task CRUD operations** (Create, Read, Update, Delete)
- **Task properties**: title, description, status, complexity, assignee, dates, progress, dependencies
- **Multiple view modes**: Flat view and Grouped by project
- **Advanced filtering**: by status (All, In Progress, Done) and by project
- **Sorting options**: by ID, complexity, progress, or project
- **Drag-and-drop support** for easy task reorganization
- **Progress tracking** with visual progress bars (0-100%)
- **Task complexity levels**: Low, Medium, High

### Multiple Visualization Views

#### 📁 Projects View
- Overview of all projects with their tasks
- Project statistics: total tasks, completion rate, average progress
- Color-coded project types
- Task breakdown by status and complexity

#### 📝 Tasks View
- Detailed task management interface
- Filter and sort capabilities
- Quick edit and delete actions
- Create tasks with project association

#### 📊 Gantt Chart
- Visual timeline representation of tasks
- Task dependencies visualization
- Date range overview
- Interactive task bars with progress indicators

#### 📋 Kanban Board
- Drag-and-drop task cards between status columns
- Visual task organization by status (In Progress, Done)
- Quick status updates via drag-and-drop
- Color-coded complexity indicators

#### 📅 Calendar View
- Monthly calendar with task visualization
- Task dates and deadlines overview
- Visual indicators for task complexity and status
- Navigation between months

### Team Management
- Team member tracking
- Task assignment to team members
- Workload visualization

### Data Persistence
- Automatic saving to JSON file
- Load sample data on startup
- Changes persist across server restarts

## 🛠️ Technology Stack

### Backend
- **FastAPI** - Modern Python web framework
- **Pydantic** - Data validation using Python type annotations
- **Uvicorn** - ASGI server for production deployment
- **Python 3.8+** - Programming language

### Frontend
- **React 18** - UI library
- **TypeScript** - Type-safe JavaScript
- **Vite** - Fast build tool and dev server
- **Tailwind CSS** - Utility-first CSS framework
- **ESLint** - Code linting and formatting

## 📋 Prerequisites

- **Python 3.8 or higher**
- **Node.js 16 or higher**
- **npm or yarn** package manager

## 🚀 Installation & Setup

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Create a virtual environment (recommended):
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS/Linux
python3 -m venv venv
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Run the backend server:
```bash
python main.py
```

The backend API will be available at `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:5173`

## 🌐 Network Access

The application supports network access, allowing you to access it from other devices on the same network.

### Backend Network Access

The backend is configured to accept connections from any IP address (`0.0.0.0:8000`).

### Frontend Network Access

To access the frontend from other devices:

1. Start the Vite dev server with the `--host` flag:
```bash
npm run dev -- --host
```

2. Access the application using your machine's IP address:
```
http://YOUR_IP_ADDRESS:5173
```

The frontend will automatically connect to the backend using the same hostname, so no additional configuration is needed.

## 📁 Project Structure

```
proposal_management/
├── backend/
│   ├── main.py              # FastAPI application and API endpoints
│   ├── requirements.txt     # Python dependencies
│   └── sample_data.json     # Data persistence file
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CalendarView.tsx    # Calendar visualization
│   │   │   ├── GanttChart.tsx      # Gantt chart view
│   │   │   ├── KanbanBoard.tsx     # Kanban board view
│   │   │   ├── ProjectView.tsx     # Projects overview
│   │   │   └── TaskManagement.tsx  # Task management interface
│   │   ├── types/
│   │   │   └── index.ts            # TypeScript type definitions
│   │   ├── App.tsx                  # Main application component
│   │   ├── main.tsx                 # Application entry point
│   │   └── index.css                # Global styles
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── README.md
```

## 🔌 API Endpoints

### Tasks
- `GET /api/tasks` - Get all tasks (optional status filter)
- `GET /api/tasks/{task_id}` - Get specific task
- `POST /api/tasks` - Create new task
- `PUT /api/tasks/{task_id}` - Update task
- `DELETE /api/tasks/{task_id}` - Delete task
- `GET /api/tasks/status/counts` - Get task count by status

### Projects
- `GET /api/projects` - Get all projects with their tasks
- `POST /api/projects` - Create new project
- `PUT /api/projects/{project_id}` - Update project
- `DELETE /api/projects/{project_id}` - Delete project and all its tasks

### Team & Statistics
- `GET /api/team` - Get all team members
- `GET /api/statistics` - Get project statistics and analytics

### API Documentation
Once the backend is running, visit:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 💾 Data Model

### Task
```typescript
{
  id: number;
  title: string;
  description: string;
  status: 'in_progress' | 'done';
  complexity: 'low' | 'medium' | 'high';
  assignee: string;
  start_date: string;  // Format: DD-MM-YYYY
  end_date: string;    // Format: DD-MM-YYYY
  progress: number;    // 0-100
  dependencies: number[];
  project_id?: number;
  project_name?: string;
}
```

### Project
```typescript
{
  id: number;
  name: string;
  description: string;
  type: 'Budgetary' | 'EPC Bidding' | 'Awarded';
  start_date: string;  // Format: DD-MM-YYYY
  end_date: string;    // Format: DD-MM-YYYY
  tasks: Task[];
}
```

## 🎨 UI Features

- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Color-coded Elements** - Visual indicators for status, complexity, and project types
- **Interactive Components** - Drag-and-drop, modals, tooltips
- **Real-time Updates** - Immediate reflection of changes across all views
- **Persistent State** - View preferences saved to localStorage
- **Modern UI** - Clean, professional interface with Tailwind CSS

## 🔧 Development

### Backend Development

Run with auto-reload:
```bash
cd backend
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Development

The Vite dev server includes:
- Hot Module Replacement (HMR)
- Fast refresh
- TypeScript checking
- ESLint integration

Run linting:
```bash
cd frontend
npm run lint
```

Build for production:
```bash
npm run build
```

Preview production build:
```bash
npm run preview
```

## 📝 Sample Data

The application comes with sample data (`backend/sample_data.json`) including:
- Multiple projects with different types
- Various tasks with different complexities and statuses
- Task assignments to team members
- Realistic project timelines

The data file is automatically updated when changes are made through the API.

## 🚀 Production Deployment

### Backend
For production deployment, consider:
- Setting specific CORS origins instead of `"*"`
- Using environment variables for configuration
- Deploying with a production ASGI server (Uvicorn with workers)
- Using a proper database (PostgreSQL, MongoDB) instead of JSON file
- Adding authentication and authorization

### Frontend
Build the production bundle:
```bash
cd frontend
npm run build
```

The `dist` folder will contain the optimized production build ready for deployment to:
- Netlify
- Vercel
- GitHub Pages
- Any static hosting service

Set the `VITE_API_URL` environment variable to point to your production API.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is open source and available for personal and commercial use.

## 👥 Team Members (Default)

- John Doe - Full Stack Developer
- Mike Brown - DevOps Engineer

Team members can be managed through the API or by modifying the backend code.

## 🐛 Known Issues & Future Enhancements

### Potential Enhancements
- [ ] User authentication and authorization
- [ ] Real-time collaboration with WebSockets
- [ ] File attachments for tasks
- [ ] Comments and activity logs
- [ ] Email notifications
- [ ] Export to PDF/Excel
- [ ] Time tracking functionality
- [ ] Resource allocation charts
- [ ] Advanced reporting and analytics
- [ ] Mobile app

## 📞 Support

For issues, questions, or suggestions, please open an issue in the repository.

---

**Built with ❤️ using FastAPI and React**

