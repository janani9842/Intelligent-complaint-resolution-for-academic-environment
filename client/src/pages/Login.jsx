import React, { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { motion } from 'framer-motion';

const Login = () => {
  const { login, register, addNotification } = useContext(AuthContext);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student' });
  const [error, setError] = useState('');

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (isLogin) {
        await login(form.email, form.password);
        addNotification('Welcome back! Logged in successfully.', 'success');
      } else {
        await register(form);
        addNotification('Account created! Welcome to EduResolve AI.', 'success');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--bg)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Background Glow Effects */}
      <div style={{
        position: 'absolute', top: '-20%', left: '-10%',
        width: '600px', height: '600px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute', bottom: '-20%', right: '-10%',
        width: '500px', height: '500px', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(34,211,238,0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      {/* Left Panel (branding) */}
      <div style={{
        flex: 1,
        flexDirection: 'column',
        justifyContent: 'center', padding: '4rem',
        background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(34,211,238,0.04))',
        borderRight: '1px solid var(--border)',
        display: window.innerWidth < 768 ? 'none' : 'flex'
      }}>
        <motion.div initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6 }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎓</div>
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '2.5rem', fontWeight: 800, lineHeight: 1.1,
            background: 'linear-gradient(135deg, var(--primary-light), var(--cyan))',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            backgroundClip: 'text', marginBottom: '1rem'
          }}>
            EduResolve AI
          </h1>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-2)', lineHeight: 1.7, maxWidth: '420px' }}>
            The intelligent platform for academic complaint resolution — powered by AI routing, priority scoring, and real-time tracking.
          </p>
          <div style={{ marginTop: '2.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {['🤖 AI-powered complaint routing', '📊 Real-time analytics dashboard', '🔔 Smart escalation system', '💬 Chat-based resolution threads'].map(f => (
              <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: 'var(--text-2)', fontSize: '0.9rem' }}>
                <span>{f}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Right Panel (form) */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <motion.div
          style={{ width: '100%', maxWidth: '420px' }}
          initial={{ y: 24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <div className="card" style={{ padding: '2.5rem' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔐</div>
              <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.4rem', fontWeight: 700 }}>
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-2)', marginTop: '4px' }}>
                {isLogin ? 'Sign in to your EduResolve account' : 'Join the smart complaint platform'}
              </p>
            </div>

            {error && (
              <div style={{
                padding: '0.875rem 1rem', marginBottom: '1.25rem',
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '10px', color: 'var(--red)', fontSize: '0.875rem', textAlign: 'center'
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {!isLogin && (
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input className="form-input" type="text" placeholder="e.g. Priya Sharma" required
                    value={form.name} onChange={e => set('name', e.target.value)} />
                </div>
              )}

              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input className="form-input" type="email" placeholder="student@college.edu" required
                  value={form.email} onChange={e => set('email', e.target.value)} />
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="••••••••" required
                  value={form.password} onChange={e => set('password', e.target.value)} />
              </div>

              {!isLogin && (
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-select" value={form.role} onChange={e => set('role', e.target.value)}>
                    <option value="student">Student</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ marginTop: '0.5rem' }}>
                {loading ? <span className="spinner" /> : (isLogin ? '→ Sign In' : '→ Create Account')}
              </button>
            </form>

            <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
              <button
                onClick={() => { setIsLogin(!isLogin); setError(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--primary-light)', cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}
              >
                {isLogin ? "Don't have an account? Register →" : '← Back to Login'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
