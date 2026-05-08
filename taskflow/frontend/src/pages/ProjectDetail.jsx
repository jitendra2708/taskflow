import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { format, isAfter, parseISO } from 'date-fns';
import './ProjectDetail.css';

const STATUSES = ['todo', 'in_progress', 'review', 'done'];
const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', review: 'Review', done: 'Done' };
const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('kanban'); // kanban | list
  const [filter, setFilter] = useState({ priority: '', assignee: '' });
  const [taskModal, setTaskModal] = useState(null); // null | 'new' | task obj
  const [memberModal, setMemberModal] = useState(false);
  const [editModal, setEditModal] = useState(false);

  const loadProject = useCallback(() =>
    api.get(`/projects/${id}`).then(r => { setProject(r.data.project); setMembers(r.data.members); }),
  [id]);

  const loadTasks = useCallback(() => {
    const params = {};
    if (filter.priority) params.priority = filter.priority;
    if (filter.assignee) params.assignee = filter.assignee;
    return api.get(`/projects/${id}/tasks`, { params }).then(r => setTasks(r.data.tasks));
  }, [id, filter]);

  useEffect(() => {
    Promise.all([loadProject(), loadTasks()]).finally(() => setLoading(false));
  }, [loadProject, loadTasks]);

  const canManage = project?.my_role === 'admin' || user?.role === 'admin';

  const updateTaskStatus = async (taskId, status) => {
    try {
      await api.patch(`/projects/${id}/tasks/${taskId}`, { status });
      setTasks(ts => ts.map(t => t.id === taskId ? { ...t, status } : t));
    } catch { toast('Failed to update task', 'error'); }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/projects/${id}/tasks/${taskId}`);
      setTasks(ts => ts.filter(t => t.id !== taskId));
      toast('Task deleted');
    } catch { toast('Failed to delete task', 'error'); }
  };

  const removeMember = async (memberId) => {
    if (!confirm('Remove this member?')) return;
    try {
      await api.delete(`/projects/${id}/members/${memberId}`);
      setMembers(m => m.filter(x => x.id !== memberId));
      toast('Member removed');
    } catch (err) { toast(err.response?.data?.error || 'Failed', 'error'); }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!project) return <div className="page-header"><h1>Project not found</h1></div>;

  const tasksByStatus = STATUSES.reduce((acc, s) => {
    acc[s] = tasks.filter(t => t.status === s);
    return acc;
  }, {});

  return (
    <div className="project-detail">
      <div className="project-detail-header">
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/projects')} style={{marginBottom: 16}}>
          ← Back
        </button>
        <div className="project-detail-title-row">
          <div>
            <div style={{display:'flex', alignItems:'center', gap:10, flexWrap:'wrap'}}>
              <h1 className="page-title">{project.name}</h1>
              <span className={`badge badge-${project.status}`}>{project.status}</span>
              <span className={`badge badge-${project.my_role || 'member'}`}>you: {project.my_role}</span>
            </div>
            {project.description && <p className="page-sub" style={{marginTop:4}}>{project.description}</p>}
          </div>
          <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
            {canManage && (
              <>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditModal(true)}>⚙️ Edit</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setMemberModal(true)}>👥 Members ({members.length})</button>
              </>
            )}
            <button className="btn btn-primary btn-sm" onClick={() => setTaskModal('new')}>+ New Task</button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="project-filters">
        <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
          <div className="filter-btns">
            <button className={`btn btn-sm ${view === 'kanban' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('kanban')}>⬛ Kanban</button>
            <button className={`btn btn-sm ${view === 'list' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setView('list')}>☰ List</button>
          </div>
          <select className="select" style={{width:'auto'}} value={filter.priority} onChange={e => setFilter(f => ({...f, priority: e.target.value}))}>
            <option value="">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
          <select className="select" style={{width:'auto'}} value={filter.assignee} onChange={e => setFilter(f => ({...f, assignee: e.target.value}))}>
            <option value="">All Members</option>
            {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </div>
        <div style={{fontSize:13, color:'var(--text-2)'}}>{tasks.length} tasks</div>
      </div>

      {/* Kanban */}
      {view === 'kanban' && (
        <div className="kanban-board">
          {STATUSES.map(status => (
            <div key={status} className="kanban-col">
              <div className="kanban-col-header">
                <span className={`badge badge-${status}`}>{STATUS_LABELS[status]}</span>
                <span className="kanban-count">{tasksByStatus[status].length}</span>
              </div>
              <div className="kanban-cards">
                {tasksByStatus[status].map(task => (
                  <TaskCard key={task.id} task={task}
                    onEdit={() => setTaskModal(task)}
                    onDelete={() => deleteTask(task.id)}
                    onStatusChange={s => updateTaskStatus(task.id, s)}
                    canManage={canManage} currentUserId={user.id}
                  />
                ))}
                {tasksByStatus[status].length === 0 && (
                  <div style={{fontSize:13, color:'var(--text-3)', textAlign:'center', padding:'20px 0'}}>Empty</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List view */}
      {view === 'list' && (
        <div className="task-table-wrap">
          {tasks.length === 0 ? <div className="empty-state"><p>No tasks found</p></div> : (
            <table className="task-table">
              <thead>
                <tr>
                  <th>Title</th><th>Status</th><th>Priority</th><th>Assignee</th><th>Due</th><th></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task.id} className="task-row" onClick={() => setTaskModal(task)}>
                    <td>{task.title}</td>
                    <td><span className={`badge badge-${task.status}`}>{task.status.replace('_',' ')}</span></td>
                    <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                    <td>
                      {task.assignee_name ? (
                        <div style={{display:'flex', alignItems:'center', gap:6}}>
                          <div className="avatar avatar-sm" style={{background: task.assignee_color}}>{task.assignee_name[0]}</div>
                          {task.assignee_name}
                        </div>
                      ) : <span style={{color:'var(--text-3)'}}>—</span>}
                    </td>
                    <td className={task.due_date && isAfter(new Date(), parseISO(task.due_date)) && task.status !== 'done' ? 'overdue' : ''}>
                      {task.due_date ? format(parseISO(task.due_date), 'MMM d') : '—'}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      {(canManage || task.creator_id === user.id) && (
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteTask(task.id)}>✕</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modals */}
      {taskModal && (
        <TaskModal
          task={taskModal === 'new' ? null : taskModal}
          projectId={id}
          members={members}
          onClose={() => setTaskModal(null)}
          onSaved={(task, isNew) => {
            if (isNew) setTasks(ts => [task, ...ts]);
            else setTasks(ts => ts.map(t => t.id === task.id ? task : t));
            setTaskModal(null);
            toast(isNew ? 'Task created!' : 'Task updated!');
          }}
        />
      )}
      {memberModal && (
        <MembersModal
          project={project} members={members}
          onClose={() => setMemberModal(false)}
          onMemberAdded={m => { loadProject(); toast('Member added!'); }}
          onMemberRemoved={removeMember}
          canManage={canManage} currentUserId={user.id}
        />
      )}
      {editModal && (
        <EditProjectModal
          project={project}
          onClose={() => setEditModal(false)}
          onSaved={(p) => { setProject(p); setEditModal(false); toast('Project updated!'); }}
        />
      )}
    </div>
  );
}

function TaskCard({ task, onEdit, onDelete, onStatusChange, canManage, currentUserId }) {
  const isOverdue = task.due_date && isAfter(new Date(), parseISO(task.due_date)) && task.status !== 'done';
  const canEdit = canManage || task.creator_id === currentUserId || task.assignee_id === currentUserId;

  return (
    <div className="task-card card">
      <div className="task-card-top">
        <span className={`badge badge-${task.priority}`}>{task.priority}</span>
        {canEdit && (
          <div className="task-card-actions">
            <button className="btn btn-ghost btn-sm btn-icon" onClick={() => onEdit()}>✏️</button>
            {canManage && <button className="btn btn-danger btn-sm btn-icon" onClick={() => onDelete()}>✕</button>}
          </div>
        )}
      </div>
      <div className="task-card-title" onClick={() => onEdit()}>{task.title}</div>
      {task.description && <div className="task-card-desc">{task.description}</div>}
      <div className="task-card-footer">
        {task.assignee_name ? (
          <div style={{display:'flex', alignItems:'center', gap:5}}>
            <div className="avatar avatar-sm" style={{background: task.assignee_color}}>{task.assignee_name[0]}</div>
            <span style={{fontSize:12, color:'var(--text-2)'}}>{task.assignee_name}</span>
          </div>
        ) : <span style={{fontSize:12, color:'var(--text-3)'}}>Unassigned</span>}
        {task.due_date && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            📅 {format(parseISO(task.due_date), 'MMM d')}
          </span>
        )}
      </div>
      <div style={{marginTop:10}}>
        <select className="select" style={{padding:'4px 8px', fontSize:12}} value={task.status}
          onChange={e => onStatusChange(e.target.value)} onClick={e => e.stopPropagation()}>
          {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>
    </div>
  );
}

function TaskModal({ task, projectId, members, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: task?.title || '', description: task?.description || '',
    status: task?.status || 'todo', priority: task?.priority || 'medium',
    assignee_id: task?.assignee_id || '', due_date: task?.due_date || '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm(f => ({...f, [k]: v}));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) { setErrors({ title: 'Title required' }); return; }
    setLoading(true);
    try {
      const payload = { ...form, assignee_id: form.assignee_id || undefined, due_date: form.due_date || undefined };
      const r = task
        ? await api.patch(`/projects/${projectId}/tasks/${task.id}`, payload)
        : await api.post(`/projects/${projectId}/tasks`, payload);
      onSaved(r.data.task, !task);
    } catch (err) {
      setErrors({ submit: err.response?.data?.error || 'Failed' });
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Title *</label>
            <input className="input" placeholder="Task title" value={form.title} onChange={e => set('title', e.target.value)} autoFocus />
            {errors.title && <div className="error-msg">{errors.title}</div>}
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="textarea" placeholder="Details..." value={form.description} onChange={e => set('description', e.target.value)} />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Status</label>
              <select className="select" value={form.status} onChange={e => set('status', e.target.value)}>
                {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Priority</label>
              <select className="select" value={form.priority} onChange={e => set('priority', e.target.value)}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label className="label">Assignee</label>
              <select className="select" value={form.assignee_id} onChange={e => set('assignee_id', e.target.value)}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="label">Due Date</label>
              <input className="input" type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} />
            </div>
          </div>
          {errors.submit && <div className="error-msg" style={{marginBottom:12}}>{errors.submit}</div>}
          <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <span className="spinner" style={{width:14,height:14}} /> : (task ? 'Save Changes' : 'Create Task')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MembersModal({ project, members, onClose, onMemberAdded, onMemberRemoved, canManage, currentUserId }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const addMember = async (e) => {
    e.preventDefault();
    if (!email) { setError('Email required'); return; }
    setLoading(true);
    try {
      await api.post(`/projects/${project.id}/members`, { email, role });
      setEmail(''); setError('');
      onMemberAdded();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Team Members</h2>
        <div className="members-list">
          {members.map(m => (
            <div key={m.id} className="member-row">
              <div className="avatar avatar-md" style={{background: m.avatar_color}}>{m.name[0]}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:500}}>{m.name}</div>
                <div style={{fontSize:12, color:'var(--text-2)'}}>{m.email}</div>
              </div>
              <span className={`badge badge-${m.role}`}>{m.role}</span>
              {canManage && m.id !== currentUserId && (
                <button className="btn btn-danger btn-sm btn-icon" onClick={() => onMemberRemoved(m.id)}>✕</button>
              )}
            </div>
          ))}
        </div>
        {canManage && (
          <>
            <div style={{borderTop:'1px solid var(--border)', margin:'20px 0'}} />
            <h3 style={{fontSize:14, fontWeight:600, marginBottom:12}}>Add Member</h3>
            <form onSubmit={addMember}>
              <div className="form-row">
                <div className="form-group" style={{flex:2}}>
                  <input className="input" placeholder="member@email.com" value={email} onChange={e => setEmail(e.target.value)} />
                </div>
                <div className="form-group">
                  <select className="select" value={role} onChange={e => setRole(e.target.value)}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              {error && <div className="error-msg" style={{marginBottom:8}}>{error}</div>}
              <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? <span className="spinner" style={{width:12,height:12}} /> : 'Add Member'}
              </button>
            </form>
          </>
        )}
        <div style={{marginTop:20, textAlign:'right'}}>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function EditProjectModal({ project, onClose, onSaved }) {
  const [form, setForm] = useState({ name: project.name, description: project.description || '', status: project.status });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setError('Name required'); return; }
    setLoading(true);
    try {
      const r = await api.patch(`/projects/${project.id}`, form);
      onSaved(r.data.project);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2 className="modal-title">Edit Project</h2>
        <form onSubmit={submit}>
          <div className="form-group">
            <label className="label">Name</label>
            <input className="input" value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="label">Description</label>
            <textarea className="textarea" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
          </div>
          <div className="form-group">
            <label className="label">Status</label>
            <select className="select" value={form.status} onChange={e => setForm(f => ({...f, status: e.target.value}))}>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          {error && <div className="error-msg" style={{marginBottom:12}}>{error}</div>}
          <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
