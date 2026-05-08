import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { format, isAfter, parseISO } from 'date-fns';
import './Dashboard.css';

const StatCard = ({ label, value, icon, color, sub }) => (
  <div className="stat-card card">
    <div className="stat-icon" style={{ background: color + '22', color }}>{icon}</div>
    <div className="stat-value">{value}</div>
    <div className="stat-label">{label}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(r => setData(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  const { stats, myTasks, recentTasks } = data || {};

  const completion = stats?.total_tasks > 0
    ? Math.round((stats.completed_tasks / stats.total_tasks) * 100) : 0;

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1 className="page-title">Good {getGreeting()}, {user.name.split(' ')[0]} 👋</h1>
          <p className="page-sub">Here's what's happening across your projects</p>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Active Projects" value={stats?.active_projects ?? 0} icon="📁" color="#6366f1" />
        <StatCard label="My Tasks" value={myTasks?.length ?? 0} icon="✅" color="#22d3a0" />
        <StatCard label="In Progress" value={stats?.in_progress_tasks ?? 0} icon="⚡" color="#60a5fa" />
        <StatCard label="Overdue" value={stats?.overdue_tasks ?? 0} icon="⚠️" color="#f87171"
          sub={stats?.overdue_tasks > 0 ? 'Needs attention' : 'All on track!'} />
      </div>

      <div className="completion-card card">
        <div className="completion-header">
          <span>Overall Completion</span>
          <span className="completion-pct">{completion}%</span>
        </div>
        <div className="progress-bar" style={{marginTop: 10}}>
          <div className="progress-fill" style={{width: `${completion}%`}} />
        </div>
        <div className="completion-detail">{stats?.completed_tasks} of {stats?.total_tasks} tasks completed</div>
      </div>

      <div className="dash-grid">
        <div>
          <h2 className="section-title">My Assigned Tasks</h2>
          {myTasks?.length === 0 ? (
            <div className="empty-state"><p>No tasks assigned to you 🎉</p></div>
          ) : (
            <div className="task-list">
              {myTasks?.map(task => (
                <Link to={`/projects/${task.project_id}`} key={task.id} className="task-item card card-hover">
                  <div className="task-item-header">
                    <span className="task-item-title">{task.title}</span>
                    <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                  </div>
                  <div className="task-item-meta">
                    <span className="tag">{task.project_name}</span>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                    {task.due_date && (
                      <span className={isOverdue(task) ? 'overdue' : 'text-muted'} style={{fontSize:12}}>
                        📅 {format(parseISO(task.due_date), 'MMM d')}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="section-title">Recent Activity</h2>
          {recentTasks?.length === 0 ? (
            <div className="empty-state"><p>No recent activity</p></div>
          ) : (
            <div className="task-list">
              {recentTasks?.map(task => (
                <Link to={`/projects/${task.project_id}`} key={task.id} className="task-item card card-hover">
                  <div className="task-item-header">
                    <span className="task-item-title">{task.title}</span>
                    <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
                  </div>
                  <div className="task-item-meta">
                    <span className="tag">{task.project_name}</span>
                    {task.assignee_name && (
                      <div style={{display:'flex', alignItems:'center', gap:4}}>
                        <div className="avatar avatar-sm" style={{background: task.assignee_color}}>{task.assignee_name[0]}</div>
                        <span style={{fontSize:12, color:'var(--text-2)'}}>{task.assignee_name}</span>
                      </div>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  return 'evening';
}

function isOverdue(task) {
  if (!task.due_date) return false;
  return isAfter(new Date(), parseISO(task.due_date)) && task.status !== 'done';
}
