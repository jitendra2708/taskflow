import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Signup() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (!form.email) e.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.password) e.password = 'Password is required';
    else if (form.password.length < 6) e.password = 'Min 6 characters';
    return e;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password, form.role);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.error || 'Signup failed';
      setErrors({ submit: msg });
    } finally {
      setLoading(false);
    }
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="auth-page">
      <div className="auth-bg"><div className="auth-glow" /></div>
      <div className="auth-card">
        <div className="auth-logo">
          <span>⚡</span>
          <span className="logo-text">TaskFlow</span>
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-sub">Start managing your team today</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">Full Name</label>
            <input className="input" placeholder="John Doe" value={form.name} onChange={e => set('name', e.target.value)} />
            {errors.name && <div className="error-msg">{errors.name}</div>}
          </div>
          <div className="form-group">
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="you@company.com" value={form.email} onChange={e => set('email', e.target.value)} />
            {errors.email && <div className="error-msg">{errors.email}</div>}
          </div>
          <div className="form-group">
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="Min 6 characters" value={form.password} onChange={e => set('password', e.target.value)} />
            {errors.password && <div className="error-msg">{errors.password}</div>}
          </div>
          <div className="form-group">
            <label className="label">Role</label>
            <div className="role-selector">
              {['member', 'admin'].map(r => (
                <div key={r} className={`role-option ${form.role === r ? 'selected' : ''}`} onClick={() => set('role', r)}>
                  {r === 'admin' ? '👑 Admin' : '👤 Member'}
                </div>
              ))}
            </div>
          </div>
          {errors.submit && <div className="error-msg" style={{marginBottom:12}}>{errors.submit}</div>}
          <button type="submit" className="btn btn-primary" style={{width:'100%', justifyContent:'center', padding:'12px'}} disabled={loading}>
            {loading ? <span className="spinner" style={{width:16,height:16}} /> : 'Create Account'}
          </button>
        </form>
        <p className="auth-link">Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </div>
  );
}
