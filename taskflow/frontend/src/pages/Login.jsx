import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Auth.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('All fields required'); return; }
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-bg">
        <div className="auth-glow" />
      </div>
      <div className="auth-card">
        <div className="auth-logo">
          <span>⚡</span>
          <span className="logo-text">TaskFlow</span>
        </div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Sign in to your workspace</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="label">Email</label>
            <input className="input" type="email" placeholder="you@company.com" value={email} onChange={e => setEmail(e.target.value)} autoFocus />
          </div>
          <div className="form-group">
            <label className="label">Password</label>
            <input className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
          </div>
          {error && <div className="error-msg" style={{marginBottom: 12}}>{error}</div>}
          <button type="submit" className="btn btn-primary" style={{width:'100%', justifyContent:'center', padding:'12px'}} disabled={loading}>
            {loading ? <span className="spinner" style={{width:16,height:16}} /> : 'Sign In'}
          </button>
        </form>

        <p className="auth-link">Don't have an account? <Link to="/signup">Create one</Link></p>
        
        <div className="auth-demo">
          <p>Demo accounts:</p>
          <div className="demo-accounts">
            <button className="demo-btn" onClick={() => { setEmail('admin@demo.com'); setPassword('demo123'); }}>
              <span className="badge badge-admin">Admin</span> admin@demo.com
            </button>
            <button className="demo-btn" onClick={() => { setEmail('member@demo.com'); setPassword('demo123'); }}>
              <span className="badge badge-member">Member</span> member@demo.com
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
