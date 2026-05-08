import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useToast } from '../context/ToastContext';
import './Projects.css';

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const toast = useToast();

  const load = () => api.get('/projects').then(r => setProjects(r.data.projects)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div className="projects-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-sub">{projects.length} project{projects.length !== 1 ? 's' : ''} in your workspace</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
          New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state" style={{marginTop: 60}}>
          <div style={{fontSize: 48, marginBottom: 16}}>📁</div>
          <h3>No projects yet</h3>
          <p>Create your first project to get started</p>
          <button className="btn btn-primary" style={{marginTop: 16}} onClick={() => setShowModal(true)}>Create Project</button>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map(p => <ProjectCard key={p.id} project={p} />)}
        </div>
      )}

      {showModal && <NewProjectModal onClose={() => setShowModal(false)} onCreated={(p) => { setProjects(prev => [p, ...prev]); setShowModal(false); toast('Project created!'); }} />}
    </div>
  );
}

function ProjectCard({ project: p }) {
  const completion = p.task_count > 0 ? Math.round((p.done_count / p.task_count) * 100) : 0;
  return (
    <Link to={`/projects/${p.id}`} className="project-card card card-hover">
      <div className="project-card-header">
        <div>
          <h3 className="project-name">{p.name}</h3>
          <span className={`badge badge-${p.status}`}>{p.status}</span>
        </div>
        <span className={`badge badge-${p.my_role || 'member'}`}>{p.my_role || 'member'}</span>
      </div>
      {p.description && <p className="project-desc">{p.description}</p>}
      <div className="project-stats">
        <span>👥 {p.member_count}</span>
        <span>✅ {p.task_count} tasks</span>
        <span>🏁 {completion}%</span>
      </div>
      <div className="progress-bar" style={{marginTop: 12}}>
        <div className="progress-fill" style={{width: `${completion}%`}} />
      </div>
    </Link>
  );
}

function NewProjectModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', description: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setErrors({ name: 'Name required' }); return; }
    setLoading(true);
    try {
      const r = await api.post('/projects', form);
      onCreated(r.data.project);
    } catch (err) {
      setErrors({ submit: err.response?.data?.error || 'Failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">New Project</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Project Name *</label>
            <input className="input" placeholder="e.g. Website Redesign" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} autoFocus />
            {errors.name && <div className="error-msg">{errors.name}</div>}
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="textarea" placeholder="What is this project about?" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
          </div>
          {errors.submit && <div className="error-msg" style={{marginBottom: 12}}>{errors.submit}</div>}
          <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{width:14,height:14}} /> : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
