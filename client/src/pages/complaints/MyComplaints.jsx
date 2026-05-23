import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

const statusSteps = ['Submitted', 'In Progress', 'Under Review', 'Resolved'];

const StatusTracker = ({ status }) => {
  const escalated = status?.includes('Escalated') || status === 'Closed';
  const steps = escalated ? ['Submitted', 'Escalated', status === 'Closed' ? 'Closed' : status] : statusSteps;
  const currentIdx = steps.findIndex(s => s === status || (s === 'Escalated' && status?.includes('Escalated')));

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
                <div className={`step-label ${done ? 'done' : ''} ${current ? 'current' : ''}`}>{step}</div>
              </div>
              {i < steps.length - 1 && <div className={`step-connector ${done ? 'done' : ''}`} />}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

const getStatusBadge = (s) => {
  if (!s) return 'badge-submitted';
  const l = s.toLowerCase();
  if (l.includes('submit')) return 'badge-submitted';
  if (l.includes('progress')) return 'badge-in';
  if (l.includes('review')) return 'badge-under';
  if (l.includes('resolved')) return 'badge-resolved';
  if (l.includes('escalated')) return 'badge-escalated';
  return 'badge-closed';
};

const getPriorityClass = (p) => ({ Low: 'low', Medium: 'medium', High: 'high', Critical: 'critical' }[p] || 'medium');

const StarRating = ({ value, onChange }) => (
  <div className="stars">
    {[1,2,3,4,5].map(n => (
      <span key={n} className={`star ${n <= value ? 'active' : ''}`} onClick={() => onChange(n)}>★</span>
    ))}
  </div>
);

const ChatThread = ({ complaint, onClose }) => {
  const { user, addNotification } = useContext(AuthContext);
  const [messages, setMessages] = useState(complaint.messages || []);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = React.useRef();

  const isOwner = complaint.submittedBy === user?._id || complaint.submittedBy?._id === user?._id;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await api.post(`/complaints/${complaint._id}/message`, { text });
      setMessages(res.data);
      setText('');
    } catch {
      addNotification('Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <motion.div className="modal" style={{ maxWidth: '600px', display: 'flex', flexDirection: 'column', maxHeight: '85vh' }}
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className="modal-header">
          <div>
            <h3>💬 Discussion Thread</h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-2)', marginTop: '2px' }}>{complaint.title}</div>
          </div>
          <button className="btn btn-outline btn-sm btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="chat-container" style={{ flex: 1 }}>
          {messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-3)', padding: '2rem', fontSize: '0.875rem' }}>
              No messages yet. Start the conversation!
            </div>
          ) : (
            messages.map((m, i) => {
              const isAdmin = m.senderRole === 'admin';
              return (
                <div key={i} className={`chat-bubble ${isAdmin ? 'admin' : 'student'}`}>
                  <div className="bubble-content">{m.text}</div>
                  <div className="bubble-meta">
                    {m.senderName} · {new Date(m.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem' }}>
          <input
            className="form-input"
            placeholder="Type a message…"
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-primary" onClick={send} disabled={sending || !text.trim()}>
            {sending ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Send →'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const MyComplaints = ({ feedbackOnly = false }) => {
  const { user, addNotification } = useContext(AuthContext);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chatComplaint, setChatComplaint] = useState(null);
  const [filter, setFilter] = useState('All');
  const [feedbackData, setFeedbackData] = useState({});
  const [submittingFb, setSubmittingFb] = useState(null);

  const FILTERS = ['All', 'Submitted', 'In Progress', 'Under Review', 'Resolved', 'Escalated'];

  useEffect(() => { fetch(); }, []);

  const fetch = async () => {
    try {
      const res = await api.get('/complaints/my');
      setComplaints(res.data);
    } catch {
      addNotification('Failed to load complaints', 'error');
    } finally {
      setLoading(false);
    }
  };

  const submitFeedback = async (id) => {
    const fb = feedbackData[id];
    if (!fb?.rating) { addNotification('Please select a star rating', 'warning'); return; }
    setSubmittingFb(id);
    try {
      await api.put(`/complaints/${id}/feedback`, { rating: fb.rating, feedback: fb.comment || '' });
      addNotification('Feedback submitted! Thank you 🙏', 'success');
      fetch();
    } catch (err) {
      addNotification(err.response?.data?.message || 'Failed to submit feedback', 'error');
    } finally {
      setSubmittingFb(null);
    }
  };

  const setFb = (id, key, val) => setFeedbackData(prev => ({ ...prev, [id]: { ...prev[id], [key]: val } }));

  let filtered = complaints;
  if (feedbackOnly) {
    filtered = complaints.filter(c => c.status === 'Resolved' && !c.rating);
  } else if (filter !== 'All') {
    filtered = complaints.filter(c => c.status?.toLowerCase().includes(filter.toLowerCase()));
  }

  return (
    <div>
      {/* Filter Tabs */}
      {!feedbackOnly && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem', padding: '0.5rem', background: 'var(--surface)', borderRadius: '12px', width: 'fit-content' }}>
          {FILTERS.map(f => (
            <button key={f}
              onClick={() => setFilter(f)}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              style={{ border: 'none' }}>
              {f}
            </button>
          ))}
        </div>
      )}

      {feedbackOnly && (
        <div className="card mb-3" style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.3)' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <span style={{ fontSize: '1.5rem' }}>⭐</span>
            <div>
              <div style={{ fontWeight: 700 }}>Pending Feedback</div>
              <div style={{ fontSize: '0.875rem', color: 'var(--text-2)' }}>Rate your resolved complaints to improve the system and boost your trust score.</div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-3)' }}>
          <div className="spinner" style={{ margin: '0 auto 1rem', width: 24, height: 24 }} />
          Loading complaints…
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>{feedbackOnly ? '🎉' : '📭'}</div>
          <h3 style={{ marginBottom: '0.5rem' }}>{feedbackOnly ? 'All feedback submitted!' : 'No complaints found'}</h3>
          <p style={{ color: 'var(--text-2)', fontSize: '0.875rem' }}>
            {feedbackOnly ? 'You\'ve rated all your resolved complaints.' : 'Try changing the filter or raise a new complaint.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {filtered.map((c, i) => (
            <motion.div key={c._id}
              className={`complaint-card priority-${getPriorityClass(c.priority)}`}
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className={`priority-badge priority-${getPriorityClass(c.priority)}`}>{c.priority}</span>
                  <span className="badge badge-submitted" style={{ background: 'var(--surface)', color: 'var(--text-2)' }}>{c.category}</span>
                  {c.isAnonymous && <span className="badge" style={{ background: 'rgba(168,85,247,0.1)', color: 'var(--purple)', border: '1px solid rgba(168,85,247,0.25)' }}>🕵️ Anonymous</span>}
                  {c.isFake && <span className="badge badge-escalated">⛔ Flagged</span>}
                </div>
                <span className={`badge ${getStatusBadge(c.status)}`}>{c.status}</span>
              </div>

              {/* Title & Description */}
              <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '4px' }}>{c.title}</h3>
              <p style={{ color: 'var(--text-2)', fontSize: '0.85rem', marginBottom: '0.875rem', lineHeight: 1.5 }}>
                {c.description?.slice(0, 160)}{c.description?.length > 160 ? '…' : ''}
              </p>

              {/* Status Tracker */}
              <StatusTracker status={c.status} />

              {/* Image Proof */}
              {c.imagePath && (
                <div style={{ marginTop: '0.75rem' }}>
                  <a href={`http://localhost:5000${c.imagePath}`} target="_blank" rel="noreferrer">
                    <img src={`http://localhost:5000${c.imagePath}`} alt="proof"
                      style={{ maxHeight: '120px', borderRadius: '8px', border: '1px solid var(--border)', cursor: 'pointer' }} />
                  </a>
                </div>
              )}

              {/* Meta & Actions */}
              <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-3)', display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <span>📍 {c.location}</span>
                  <span>🏢 {c.assignedDept}</span>
                  <span>📅 {new Date(c.createdAt).toLocaleDateString('en-IN')}</span>
                  {c.slaDeadline && <span>⏰ SLA: {new Date(c.slaDeadline).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>}
                </div>
                <button className="btn btn-outline btn-sm" onClick={() => setChatComplaint(c)}>
                  💬 Discussion {c.messages?.length > 0 && `(${c.messages.length})`}
                </button>
              </div>

              {/* Auto Reply */}
              {c.autoReply && (
                <div style={{ marginTop: '0.875rem', padding: '0.75rem 1rem', background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--text-2)', lineHeight: 1.5 }}>
                  <span style={{ color: 'var(--primary-light)', fontWeight: 700 }}>🤖 Auto-Reply: </span>{c.autoReply}
                </div>
              )}

              {/* Escalation warning */}
              {c.status?.includes('Escalated') && (
                <div style={{ marginTop: '0.875rem', padding: '0.75rem 1rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', fontSize: '0.8rem', color: 'var(--red)' }}>
                  🚨 Escalated to {c.status.includes('HOD') ? 'Head of Department (HOD)' : 'Principal'} due to SLA breach.
                </div>
              )}

              {/* Feedback Section */}
              {c.status === 'Resolved' && !c.rating && (
                <div style={{ marginTop: '1rem', padding: '1rem', background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: '10px' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.75rem', fontSize: '0.9rem' }}>⭐ Rate this Resolution</div>
                  <StarRating
                    value={feedbackData[c._id]?.rating || 0}
                    onChange={v => setFb(c._id, 'rating', v)}
                  />
                  <textarea className="form-textarea" rows={2} placeholder="Optional: Any comments about the resolution?"
                    style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}
                    value={feedbackData[c._id]?.comment || ''}
                    onChange={e => setFb(c._id, 'comment', e.target.value)} />
                  <button className="btn btn-primary btn-sm" style={{ marginTop: '0.75rem' }}
                    disabled={submittingFb === c._id || !feedbackData[c._id]?.rating}
                    onClick={() => submitFeedback(c._id)}>
                    {submittingFb === c._id ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Submit Feedback'}
                  </button>
                </div>
              )}

              {/* Rating display */}
              {c.rating && (
                <div style={{ marginTop: '0.875rem', padding: '0.75rem 1rem', background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '8px', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--green)', fontWeight: 700 }}>Your Rating: </span>
                  {'★'.repeat(c.rating)}{'☆'.repeat(5 - c.rating)}
                  {c.feedback && <span style={{ color: 'var(--text-2)', marginLeft: '0.5rem' }}>· "{c.feedback}"</span>}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {/* Chat Modal */}
      <AnimatePresence>
        {chatComplaint && (
          <ChatThread complaint={chatComplaint} onClose={() => { setChatComplaint(null); fetch(); }} />
        )}
      </AnimatePresence>
    </div>
  );
};

export default MyComplaints;
