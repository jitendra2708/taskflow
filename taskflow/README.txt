TaskFlow - Team Task Manager
============================

A full-stack team task management application with role-based access control, Kanban boards, and real-time project tracking.

LIVE URL
--------
https://taskflow-production.up.railway.app (replace with your Railway URL after deploy)

GITHUB REPO
-----------
https://github.com/yourusername/taskflow (replace with your repo URL)

DEMO ACCOUNTS
-------------
Admin:  admin@demo.com  / demo123
Member: member@demo.com / demo123

FEATURES
--------
Authentication & Authorization:
  - JWT-based signup/login
  - Role-based access: Admin and Member roles
  - Per-project roles (project admin / member)
  - Protected routes on both frontend and backend

Projects:
  - Create, edit, archive, and delete projects
  - Add/remove team members with role assignment
  - Project status tracking (active / completed / archived)
  - Progress visualization with completion percentage

Tasks:
  - Full CRUD with title, description, status, priority, assignee, due date
  - Kanban board view (drag-free column-based status update)
  - List/table view with sorting and filtering
  - Priority levels: low, medium, high, urgent
  - Status: todo, in_progress, review, done
  - Overdue detection and highlighting
  - Filter by priority and assignee

Dashboard:
  - Personal stats: active projects, assigned tasks, overdue count
  - Overall completion progress bar
  - My assigned tasks (prioritized)
  - Recent activity feed

Admin Panel:
  - View all users
  - Change user roles (admin/member)

TECH STACK
----------
Backend:
  - Node.js + Express
  - SQLite via better-sqlite3 (zero-config, file-based)
  - JWT authentication (jsonwebtoken)
  - Password hashing (bcryptjs)
  - Input validation (express-validator)
  - CORS support

Frontend:
  - React 18 + React Router v6
  - Vite build tool
  - Axios for API calls
  - date-fns for date handling
  - Custom CSS design system (dark theme)

DATABASE SCHEMA
---------------
users          - id, name, email, password(hashed), role, avatar_color, created_at
projects       - id, name, description, status, owner_id, created_at
project_members- id, project_id, user_id, role, joined_at
tasks          - id, title, description, status, priority, project_id, assignee_id, creator_id, due_date, created_at, updated_at

REST API ENDPOINTS
------------------
POST   /api/auth/signup          Register new user
POST   /api/auth/login           Login
GET    /api/auth/me              Get current user

GET    /api/projects             List user's projects
POST   /api/projects             Create project
GET    /api/projects/:id         Get project + members
PATCH  /api/projects/:id         Update project (admin)
DELETE /api/projects/:id         Delete project (owner/admin)
POST   /api/projects/:id/members Add member (admin)
DELETE /api/projects/:id/members/:uid Remove member (admin)

GET    /api/projects/:id/tasks   List tasks (with filters)
POST   /api/projects/:id/tasks   Create task
PATCH  /api/projects/:id/tasks/:tid Update task
DELETE /api/projects/:id/tasks/:tid Delete task

GET    /api/dashboard            Personal dashboard stats
GET    /api/users                All users (admin only)
GET    /api/users/search         Search users by name/email
PATCH  /api/users/:id/role       Change user role (admin only)

LOCAL DEVELOPMENT
-----------------
Prerequisites: Node.js 18+

1. Clone the repo:
   git clone https://github.com/yourusername/taskflow
   cd taskflow

2. Install backend deps:
   cd backend && npm install

3. Seed demo data:
   node seed.js

4. Start backend:
   npm start   (runs on port 5000)

5. Install frontend deps (new terminal):
   cd frontend && npm install

6. Start frontend:
   npm run dev   (runs on port 5173, proxies API to port 5000)

7. Open http://localhost:5173

RAILWAY DEPLOYMENT
------------------
1. Push this repo to GitHub

2. Go to railway.app, create new project from GitHub repo

3. Add environment variables:
   JWT_SECRET=your-random-secret-string-here
   NODE_ENV=production
   DB_PATH=/data/taskflow.db

4. Add a Volume at path /data (for persistent SQLite storage)

5. After deploy, open Shell and run:
   node backend/seed.js

6. Copy the Railway URL and you're live!

ROLE-BASED ACCESS CONTROL
--------------------------
System roles (Admin / Member):
  - Admin: can view all projects, manage all users, change roles
  - Member: can only see projects they're part of

Project roles (Admin / Member):
  - Project Admin: can edit project, add/remove members, manage all tasks
  - Project Member: can create/edit own tasks and assigned tasks

Task permissions:
  - Task creator can always edit their task
  - Assigned user can update task status
  - Project admin can edit/delete any task

SECURITY
--------
  - Passwords hashed with bcrypt (10 rounds)
  - JWT tokens expire in 7 days
  - All routes protected with authentication middleware
  - Role checks on every sensitive operation
  - SQL injection prevention via parameterized queries
  - Input validation and sanitization on all endpoints
