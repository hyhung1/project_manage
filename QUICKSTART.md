# Quick Start Guide 🚀

Get your Project Management App up and running in minutes!

## Step 1: Backend Setup

### Windows
```bash
cd backend
pip install -r requirements.txt
start.bat
```

### macOS/Linux
```bash
cd backend
pip install -r requirements.txt
chmod +x start.sh
./start.sh
```

Or simply:
```bash
cd backend
pip install -r requirements.txt
python main.py
```

✅ Backend will run at: **http://localhost:8000**

## Step 2: Frontend Setup

Open a **NEW terminal window** and run:

### Windows
```bash
cd frontend
npm install
start.bat
```

### macOS/Linux
```bash
cd frontend
npm install
chmod +x start.sh
./start.sh
```

Or simply:
```bash
cd frontend
npm install
npm run dev
```

✅ Frontend will run at: **http://localhost:3000**

## Step 3: Access the Application

Open your browser and navigate to:
👉 **http://localhost:3000**

## What You'll See

### 📝 Task Management
- Table view with all tasks
- Create, edit, and delete tasks
- Filter by status and sort by priority

### 📅 Gantt Chart
- Visual timeline of all tasks
- Color-coded by priority
- Shows dependencies and progress

### 📋 Kanban Board
- Drag-and-drop interface
- Move tasks between columns (To Do → In Progress → Review → Done)
- Visual cards with all task details

## Sample Data

The app comes with 10 pre-loaded tasks to help you visualize all features immediately!

## Troubleshooting

### Backend won't start?
- Make sure Python 3.8+ is installed: `python --version`
- Check if port 8000 is available
- Try: `pip install -r requirements.txt` again

### Frontend won't start?
- Make sure Node.js 16+ is installed: `node --version`
- Check if port 3000 is available
- Try deleting `node_modules` and running `npm install` again

### Can't see data?
- Make sure **both** backend and frontend are running
- Check browser console for errors (F12)
- Verify backend is at http://localhost:8000

## Need More Help?

Check the full [README.md](README.md) for detailed documentation!

---

**Enjoy managing your projects! 🎉**

