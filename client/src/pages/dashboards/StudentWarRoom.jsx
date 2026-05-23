import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

const statusSteps = ['Submitted', 'In Progress', 'Under Review', 'Resolved'];

const StatusTracker = ({ status }) => {
  const escalated = status?.includes('Escalated') || status === 'Closed';
  const steps = escalated
    ? ['Submitted', 'Escalated', 'Closed']
    : statusSteps;

  const currentIdx = steps.findIndex(s =>
    status === s || (s === 'Escalated' && status?.includes('Escalated'))
  );

  return (
    <div className="status-tracker">
      <div className="status-steps">
        {steps.map((step, i) => {
          const done = i < currentIdx;
          const current = i === currentIdx;
          return (
            <React.Fragment key={step}>
              <div className="status-step">
                <div className={`step-circle ${done ? 'done' : ''} ${current ? 'current' : ''}`}>
                  {done ? '✓' : i + 1}
                </div>
                <div className={`step-label ${done ? 'done' : ''} ${current ? 'current' : ''}`}>
                  {step}
                </div>
              </div>
              {i < steps.length - 1 && (
                <div className={`step-connector ${done ? 'done' : ''}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const getPriorityClass = (p) => {
  const m = { Low: 'low', Medium: 'medium', High: 'high', Critical: 'critical' };
  return m[p] || 'medium';
};

const getStatusBadge = (status) => {
  if (!status) return 'badge-submitted';
  const s = status.toLowerCase();
  if (s.includes('submit')) return 'badge-submitted';
  if (s.includes('progress')) return 'badge-in';
  if (s.includes('review')) return 'badge-under';
  if (s.includes('resolved')) return 'badge-resolved';
  if (s.includes('escalated')) return 'badge-escalated';
  if (s.includes('closed')) return 'badge-closed';
  return 'badge-submitted';
};

const StudentDashboard = () => {
  const { user, addNotification, refreshUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, resolved: 0, pending: 0, escalated: 0 });

  useEffect(() => {
    fetchComplaints();
    refreshUser();
  }, []);

  const fetchComplaints = async () => {
    try {
      const res = await api.get('/complaints/my');
      const data = res.data;
      setComplaints(data);
      setStats({
        total: data.length,
        resolved: data.filter(c => c.status === 'Resolved').length,
        pending: data.filter(c => ['Submitted', 'In Progress', 'Under Review'].includes(c.status)).length,
        escalated: data.filter(c => c.status?.includes('Escalated')).length
      });
    } catch {
      addNotification('Failed to load complaints', 'error');
    } finally {
      setLoading(false);
    }
  };

  const recent = complaints.slice(0, 3);

  const getTrustLabel = (score) => {
    if (score >= 80) return { text: 'HIGH TRUST', color: 'var(--green)', bg: 'rgba(16,185,129,0.1)' };
    if (score >= 50) return { text: 'MEDIUM TRUST', color: 'var(--amber)', bg: 'rgba(245,158,11,0.1)' };
    return { text: 'LOW TRUST', color: 'var(--red)', bg: 'rgba(239,68,68,0.1)' };
  };

  const trust = getTrustLabel(user?.trustScore || 100);

  return (
    <div>
      {/* Welcome Banner */}
      <motion.div
        className="card mb-4"
        style={{
          background: 'linear-gradient(135deg, rgba(99,102,241,0.12), rgba(34,211,238,0.06))',
          border: '1px solid rgba(99,102,241,0.25)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem'
        }}
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      >
        <div>
          <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.4rem', fontWeight: 800, marginBottom: '4px' }}>
            Welcome back, {user?.name?.split(' ')[0]} 👋
          </h2>
          <p style={{ color: 'var(--text-2)', fontSize: '0.9rem' }}>Track your complaints, raise new issues and stay informed.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ padding: '0.5rem 1rem', background: trust.bg, borderRadius: '20px', border: `1px solid ${trust.color}33`, color: trust.color, fontSize: '0.8rem', fontWeight: 700 }}>
            🛡️ {trust.text} · {user?.trustScore || 100}/100
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/report')}>
            ➕ Raise Complaint
          </button>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid-4 mb-4">
        {[
          { label: 'Total Filed', value: stats.total, icon: '📋', color: 'var(--primary)', bg: 'rgba(99,102,241,0.1)' },
          { label: 'Resolved', value: stats.resolved, icon: '✅', color: 'var(--green)', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Pending', value: stats.pending, icon: '⏳', color: 'var(--amber)', bg: 'rgba(245,158,11,0.1)' },
          { label: 'Escalated', value: stats.escalated, icon: '🚨', color: 'var(--red)', bg: 'rgba(239,68,68,0.1)' },
        ].map((s, i) => (
          <motion.div key={s.label} className="stat-card anim-fade-up" style={{ animationDelay: `${i * 0.07}s`, opacity: 0 }}>
            <div className="stat-icon" style={{ background: s.bg }}>
              <span>{s.icon}</span>
            </div>
            <div className="stat-info">
              <div className="value" style={{ color: s.color }}>{s.value}</div>
              <div className="label">{s.label}</div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent Complaints */}
      <div className="section-title">📋 Recent Complaints</div>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-3)' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem', width: 24, height: 24 }} />
          Loading complaints…
        </div>
      ) : complaints.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
          <h3 style={{ marginBottom: '0.5rem' }}>No complaints yet</h3>
          <p style={{ color: 'var(--text-2)', marginBottom: '1.5rem' }}>Have an issue? Raise a complaint and our AI will route it instantly.</p>
          <button className="btn btn-primary" onClick={() => navigate('/report')}>Raise First Complaint</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {recent.map((c, i) => (
            <motion.div
              key={c._id}
              className={`complaint-card priority-${getPriorityClass(c.priority)}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`priority-badge priority-${getPriorityClass(c.priority)}`}>{c.priority}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>→ {c.assignedDept}</span>
                </div>
                <span className={`badge ${getStatusBadge(c.status)}`}>{c.status}</span>
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '4px' }}>
                {c.isAnonymous ? '🕵️ [Anonymous]' : ''} {c.title}
              </h3>
              <p style={{ color: 'var(--text-2)', fontSize: '0.85rem', marginBottom: '0.75rem', lineHeight: 1.5 }}>
                {c.description?.slice(0, 120)}{c.description?.length > 120 ? '…' : ''}
              </p>

              <StatusTracker status={c.status} />

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-3)', display: 'flex', gap: '1rem' }}>
                  <span>📍 {c.location}</span>
                  <span>📅 {new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => navigate('/my-complaints')}>
                  View Details →
                </button>
              </div>
            </motion.div>
          ))}
          {complaints.length > 3 && (
            <button className="btn btn-outline" onClick={() => navigate('/my-complaints')} style={{ width: '100%' }}>
              View All {complaints.length} Complaints →
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
