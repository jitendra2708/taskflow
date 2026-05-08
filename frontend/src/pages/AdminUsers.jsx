import React, { useEffect, useState } from 'react';
import api from '../api';
import { useToast } from '../context/ToastContext';
import { format, parseISO } from 'date-fns';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    api.get('/users').then(r => setUsers(r.data.users)).finally(() => setLoading(false));
  }, []);

  const changeRole = async (userId, role) => {
    try {
      await api.patch(`/users/${userId}/role`, { role });
      setUsers(us => us.map(u => u.id === userId ? { ...u, role } : u));
      toast('Role updated');
    } catch (err) {
      toast(err.response?.data?.error || 'Failed', 'error');
    }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div style={{maxWidth: 900}}>
      <div className="page-header">
        <div>
          <h1 className="page-title">User Management</h1>
          <p className="page-sub">{users.length} registered users</p>
        </div>
      </div>

      <div className="card" style={{padding: 0, overflow: 'hidden'}}>
        <table className="task-table" style={{borderCollapse:'collapse'}}>
          <thead>
            <tr>
              <th style={{padding:'14px 20px'}}>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} style={{borderBottom:'1px solid var(--border)'}}>
                <td style={{padding:'12px 20px'}}>
                  <div style={{display:'flex', alignItems:'center', gap:10}}>
                    <div className="avatar avatar-md" style={{background: u.avatar_color}}>{u.name[0]}</div>
                    <span style={{fontWeight:500}}>{u.name}</span>
                  </div>
                </td>
                <td style={{color:'var(--text-2)', fontSize:14}}>{u.email}</td>
                <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                <td style={{color:'var(--text-2)', fontSize:13}}>
                  {format(parseISO(u.created_at), 'MMM d, yyyy')}
                </td>
                <td>
                  <select className="select" style={{width:'auto', padding:'4px 8px', fontSize:13}}
                    value={u.role} onChange={e => changeRole(u.id, e.target.value)}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
