// src/App.jsx
import React, { useState, useEffect, useRef, useContext } from "react";
import { auth, db } from "./firebase";
import {
  collection,
  addDoc,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  orderBy,
} from "firebase/firestore";
import toast, { Toaster } from 'react-hot-toast';
import { AuthContext } from "./AuthContext";
import Login from "./Login";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import "./App.css";

// For sound effects (optional)
import useSound from 'use-sound';
// You can add sound files later
// import pomodoroStartSound from './sounds/start.mp3';
// import pomodoroEndSound from './sounds/end.mp3';

function App() {
  const { currentUser } = useContext(AuthContext);
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState(new Date());
  const [pomodoroTime, setPomodoroTime] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [filter, setFilter] = useState("all"); // all, active, completed
  const [searchTerm, setSearchTerm] = useState("");
  const timerRef = useRef(null);

  // Sound effects (optional - uncomment when you have sound files)
  // const [playStart] = useSound(pomodoroStartSound);
  // const [playEnd] = useSound(pomodoroEndSound);

  // If not logged in, show Login component
  if (!currentUser) {
    return <Login />;
  }

  // Firestore tasks listener
  useEffect(() => {
    if (!currentUser) return;
    
    const q = query(collection(db, "tasks"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      console.error("Firestore error:", error);
      toast.error("Error loading tasks");
    });
    
    return () => unsubscribe();
  }, [currentUser]);

  // Add Task
  const addTask = async () => {
    if (!newTask.trim()) return toast.error("Enter a task");
    
    const loadingToast = toast.loading('Adding task...');
    
    try {
      await addDoc(collection(db, "tasks"), {
        text: newTask,
        priority,
        dueDate: dueDate.toISOString(),
        completed: false,
        createdAt: serverTimestamp(),
        userId: currentUser.uid,
        timestamp: serverTimestamp(),
      });
      setNewTask("");
      setPriority("medium");
      setDueDate(new Date());
      toast.dismiss(loadingToast);
      toast.success("✨ Task added successfully!");
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error("Failed to add task");
      console.error("Error adding task:", error);
    }
  };

  // Toggle Task Complete
  const toggleComplete = async (id, completed) => {
    try {
      await updateDoc(doc(db, "tasks", id), { 
        completed: !completed,
        completedAt: !completed ? serverTimestamp() : null
      });
      toast.success(!completed ? "✅ Task completed!" : "🔄 Task reopened");
    } catch (error) {
      toast.error("Failed to update task");
    }
  };

  // Edit Task
  const editTask = async (id, currentText, currentPriority, currentDueDate) => {
    const newText = prompt("Edit task:", currentText);
    if (!newText) return;
    
    try {
      await updateDoc(doc(db, "tasks", id), { 
        text: newText,
        updatedAt: serverTimestamp()
      });
      toast.success("📝 Task updated");
    } catch (error) {
      toast.error("Failed to update task");
    }
  };

  // Delete Task
  const removeTask = async (id) => {
    if (window.confirm("Are you sure you want to delete this task?")) {
      try {
        await deleteDoc(doc(db, "tasks", id));
        toast.success("🗑️ Task deleted");
      } catch (error) {
        toast.error("Failed to delete task");
      }
    }
  };

  // Pomodoro Timer
  const startPomodoro = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsActive(true);
    // playStart(); // Uncomment for sound
    
    timerRef.current = setInterval(() => {
      setPomodoroTime((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          setIsActive(false);
          // playEnd(); // Uncomment for sound
          toast.success("🍅 Pomodoro complete! Time for a break!", {
            icon: '🎉',
            duration: 5000
          });
          return 25 * 60;
        }
        return t - 1;
      });
    }, 1000);
    
    toast.success("🍅 Pomodoro started! Focus! Focus! Focus!", {
      icon: '⏰',
      duration: 3000
    });
  };

  const pausePomodoro = () => {
    clearInterval(timerRef.current);
    setIsActive(false);
    toast("⏸️ Pomodoro paused");
  };

  const resetPomodoro = () => {
    clearInterval(timerRef.current);
    setPomodoroTime(25 * 60);
    setIsActive(false);
    toast("🔄 Pomodoro reset");
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Get Priority Color
  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'high': return '#ff4444';
      case 'medium': return '#ffbb33';
      case 'low': return '#00C851';
      default: return '#aaa';
    }
  };

  // Get Priority Emoji
  const getPriorityEmoji = (priority) => {
    switch(priority) {
      case 'high': return '🔴';
      case 'medium': return '🟡';
      case 'low': return '🟢';
      default: return '⚪';
    }
  };

  // Filter tasks
  const filteredTasks = tasks
    .filter(t => t.userId === currentUser.uid)
    .filter(t => {
      if (filter === 'active') return !t.completed;
      if (filter === 'completed') return t.completed;
      return true;
    })
    .filter(t => 
      t.text.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // Statistics
  const totalTasks = tasks.filter(t => t.userId === currentUser.uid).length;
  const completedTasks = tasks.filter(t => t.userId === currentUser.uid && t.completed).length;
  const activeTasks = totalTasks - completedTasks;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="app-container">
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
            borderRadius: '10px',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: '#4ade80',
              secondary: '#fff',
            },
          },
        }}
      />

      {/* Header */}
      <header>
        <div>
          <h1>⚡ Daily Momentum</h1>
          <p className="date-display">{new Date().toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}</p>
        </div>
        <div className="user-info">
          <span className="user-email">{currentUser.email}</span>
          <button onClick={() => auth.signOut()} className="logout-btn">
            🚪 Logout
          </button>
        </div>
      </header>

      {/* Stats Dashboard */}
      <div className="stats-dashboard">
        <div className="stat-card">
          <span className="stat-value">{totalTasks}</span>
          <span className="stat-label">Total Tasks</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{activeTasks}</span>
          <span className="stat-label">Active</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{completedTasks}</span>
          <span className="stat-label">Completed</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{completionRate}%</span>
          <span className="stat-label">Progress</span>
        </div>
      </div>

      {/* Pomodoro Timer */}
      <div className={`pomodoro-card ${isActive ? 'active' : ''}`}>
        <h2>🍅 Pomodoro Timer</h2>
        <div className="timer-display">{formatTime(pomodoroTime)}</div>
        <div className="timer-controls">
          {!isActive ? (
            <button onClick={startPomodoro} className="start-btn">
              ▶️ Start Focus
            </button>
          ) : (
            <button onClick={pausePomodoro} className="pause-btn">
              ⏸️ Pause
            </button>
          )}
          <button onClick={resetPomodoro} className="reset-btn">
            🔄 Reset
          </button>
        </div>
      </div>

      {/* Add Task Section */}
      <div className="add-task-card">
        <h3>➕ Add New Task</h3>
        <input
          type="text"
          placeholder="What needs to be done?"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && addTask()}
          className="task-input"
        />
        
        <div className="task-options">
          <select value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="high">🔴 High Priority</option>
            <option value="medium">🟡 Medium Priority</option>
            <option value="low">🟢 Low Priority</option>
          </select>
          
          <DatePicker
            selected={dueDate}
            onChange={(date) => setDueDate(date)}
            className="date-picker"
            minDate={new Date()}
            placeholderText="Select due date"
          />
        </div>
        
        <button onClick={addTask} className="add-btn">
          ➕ Add Task
        </button>
      </div>

      {/* Tasks Filter and Search */}
      <div className="tasks-header">
        <div className="filter-buttons">
          <button 
            className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All ({totalTasks})
          </button>
          <button 
            className={`filter-btn ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active ({activeTasks})
          </button>
          <button 
            className={`filter-btn ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed ({completedTasks})
          </button>
        </div>
        
        <input
          type="text"
          placeholder="🔍 Search tasks..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      {/* Tasks List */}
      <div className="tasks-list">
        {filteredTasks.length === 0 ? (
          <div className="empty-state">
            <span className="empty-emoji">✨</span>
            <p>No tasks found</p>
            <small>Add a new task to get started!</small>
          </div>
        ) : (
          filteredTasks.map((task) => (
            <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
              <input
                type="checkbox"
                checked={task.completed || false}
                onChange={() => toggleComplete(task.id, task.completed)}
              />
              
              <span className="task-text">{task.text}</span>
              
              <span 
                className="priority-badge"
                style={{ backgroundColor: getPriorityColor(task.priority || 'medium') }}
              >
                {getPriorityEmoji(task.priority || 'medium')} {task.priority || 'medium'}
              </span>
              
              {task.dueDate && (
                <span className="due-date">
                  📅 {new Date(task.dueDate).toLocaleDateString()}
                </span>
              )}
              
              <div className="task-actions">
                <button 
                  onClick={() => editTask(task.id, task.text, task.priority, task.dueDate)} 
                  className="edit-btn"
                  title="Edit task"
                >
                  ✏️
                </button>
                <button 
                  onClick={() => removeTask(task.id)} 
                  className="delete-btn"
                  title="Delete task"
                >
                  🗑️
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Progress Bar */}
      {totalTasks > 0 && (
        <div className="progress-section">
          <div className="progress-header">
            <span>Daily Progress</span>
            <span>{completedTasks}/{totalTasks} tasks</span>
          </div>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${completionRate}%` }}
            ></div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;