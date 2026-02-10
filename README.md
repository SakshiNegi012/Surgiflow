# 🏥 SurgiFlow - Intelligent OT Management System

Modern web application for hospital operating theatre scheduling with intelligent conflict detection and resolution.

---

## 🚀 How to Run in VS Code

### Step 1: Open Terminal in VS Code
Press `` Ctrl + ` `` (backtick) or go to Terminal → New Terminal

### Step 2: Run These Commands

```bash
# Activate virtual environment
venv\Scripts\activate

# Run the application
python backend/app.py
```

### Step 3: Open Browser
```
http://127.0.0.1:5000/surgiflow
```

**That's it!** 🎉

---

## 📝 First Time Setup (Only Once)

If running for the first time, do this once:

```bash
# Create virtual environment
python -m venv venv

# Activate it
venv\Scripts\activate

# Install dependencies
pip install flask psycopg2-binary

# Edit backend/db_connection.py with your PostgreSQL password
# Then run: python backend/app.py
```

---

## 📁 Project Structure

```
surgiflow/
├── backend/
│   ├── app.py              # Flask application
│   └── db_connection.py    # Database config
├── frontend/
│   ├── static/
│   │   ├── dashboard_app.js  # React app
│   │   └── styles.css        # Styles
│   └── templates/
│       └── dashboard.html    # Main page
└── README.md
```

---

## 🎮 Usage

### Add Surgery
1. Click "Add Surgery"
2. Fill all fields (Surgeon, Type, Theatre, Date, Time, Priority)
3. Click "Save Surgery"

### Handle Conflicts
When conflict detected, choose:
- **Modify New Surgery** - Change time/theatre manually
- **Move Existing** - Auto-move to other OT
- **Force Save** - Save despite conflict

### Delete Surgery
1. Go to Dashboard
2. Click "Delete" button
3. Confirm deletion

---

## 🛠️ Tech Stack

**Backend:** Flask, PostgreSQL, psycopg2  
**Frontend:** React, Babel, Custom CSS  
**Features:** Conflict detection, Auto-resolution, Priority scheduling

---

## 🔌 API Endpoints

```
GET  /api/surgeries          # Get all surgeries
POST /api/add_surgery        # Add new surgery
GET  /delete_surgery/<id>    # Delete surgery
GET  /api/conflicts          # Get conflicts
POST /api/resolve_surgery/<id>  # Resolve conflict
```

---

## 🐛 Troubleshooting

**Database error?**
```bash
# Check PostgreSQL is running
# Verify credentials in db_connection.py
```

**Old code showing?**
```
Press Ctrl + Shift + R (hard refresh)
```

**Port in use?**
```bash
# Change port in app.py or stop other Flask instances
```

---

## 📊 Database Setup

```sql
-- Create database
CREATE DATABASE surgeries;

-- Table is auto-created on first run
```

---

## 🎓 OS Concepts

- ✅ Deadlock Detection
- ✅ Conflict Resolution
- ✅ Resource Allocation
- ✅ Priority Scheduling
- ✅ Automatic Retry

---

## 👨‍💻 Developer

**Project:** SurgiFlow  
**Type:** Hospital Management System  
**Year:** 2025

---

## 📝 License

Educational Project
