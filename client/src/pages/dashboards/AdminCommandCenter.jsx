import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';
import { Bar, Doughnut, Pie, Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement, PointElement, LineElement);

// Reusable Status Badge Component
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

const AdminCommandCenter = ({ tab = 'overview' }) => {
  const { user, addNotification } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState({ total: 0, pending: 0, resolved: 0, escalated: 0, critical: 0 });
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const [priorities, setPriorities] = useState([]);
  const [users, setUsers] = useState([]);
  const [activeTab, setActiveTab] = useState(tab);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [msgText, setMsgText] = useState('');

  useEffect(() => {
    setActiveTab(tab);
    fetchAllData();
  }, [tab]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [ovRes, compRes, deptRes, heatRes, priRes, userRes] = await Promise.all([
        api.get('/admin/analytics/overview'),
        api.get('/admin/complaints'),
        api.get('/admin/analytics/departments'),
        api.get('/admin/analytics/heatmap'),
        api.get('/admin/analytics/priority'),
        api.get('/admin/users')
      ]);
      setOverview(ovRes.data);
      setComplaints(compRes.data);
      setDepartments(deptRes.data);
      setHeatmap(heatRes.data);
      setPriorities(priRes.data);
      setUsers(userRes.data);
    } catch (err) {
      addNotification('Failed to sync with Command Center', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      await api.patch(`/admin/complaints/${id}/status`, { status });
      addNotification(`Status updated to ${status}`, 'success');
      fetchAllData();
    } catch {
      addNotification('Failed to update status', 'error');
    }
  };

  const markFake = async (id) => {
    if (!window.confirm('Mark this complaint as fraudulent? This will penalize the student\'s trust score.')) return;
    try {
      await api.put(`/admin/complaints/${id}/fake`);
      addNotification('Complaint flagged as fake. Trust score reduced.', 'warning');
      fetchAllData();
    } catch {
      addNotification('Failed to flag complaint', 'error');
    }
  };

  const sendAdminMessage = async () => {
    if (!msgText.trim() || !selectedComplaint) return;
    try {
      const res = await api.post(`/complaints/${selectedComplaint._id}/message`, { text: msgText });
      setSelectedComplaint({ ...selectedComplaint, messages: res.data });
      setMsgText('');
    } catch {
      addNotification('Message failed to transmit', 'error');
    }
  };

  if (loading && activeTab === 'overview') {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Syncing Command Center Overview...</p>
      </div>
    );
  }

  return (
    <div className="admin-container">
      {/* Overview Dashboard */}
      {activeTab === 'overview' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="grid-4 mb-4">
            {[
              { label: 'Total Anomalies', value: overview.total, icon: '📂', color: 'var(--text)' },
              { label: 'Pending Action', value: overview.pending, icon: '⏳', color: 'var(--amber)' },
              { label: 'Resolved', value: overview.resolved, icon: '✅', color: 'var(--green)' },
              { label: 'Critical / Urgent', value: overview.critical, icon: '🚨', color: 'var(--red)' }
            ].map((s, i) => (
              <motion.div key={i} className="stat-card" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.1 }}>
                <div className="stat-icon" style={{ background: 'var(--surface)' }}>{s.icon}</div>
                <div className="stat-info">
                  <div className="value" style={{ color: s.color }}>{s.value}</div>
                  <div className="label">{s.label}</div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 className="section-title">🏢 Departmental Distribution</h3>
              <div style={{ height: '300px' }}>
                <Bar
                  data={{
                    labels: departments.map(d => d._id),
                    datasets: [{
                      label: 'Total Complaints',
                      data: departments.map(d => d.total),
                      backgroundColor: 'rgba(99,102,241,0.5)',
                      borderColor: 'var(--primary)',
                      borderWidth: 1
                    }]
                  }}
                  options={{ maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { color: 'var(--text-3)' } }, x: { ticks: { color: 'var(--text-3)' } } } }}
                />
              </div>
            </div>
            <div className="card">
              <h3 className="section-title">📍 Location Heatmap</h3>
              <div style={{ height: '300px' }}>
                <Doughnut
                  data={{
                    labels: heatmap.map(h => h._id),
                    datasets: [{
                      data: heatmap.map(h => h.count),
                      backgroundColor: ['#6366f1', '#22d3ee', '#a855f7', '#10b981', '#f59e0b', '#ef4444'],
                      borderWidth: 0
                    }]
                  }}
                  options={{ maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: 'var(--text-2)' } } } }}
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <div className="grid-2">
          <div className="card">
            <h3 className="section-title">⚡ Priority Breakdown</h3>
            <div style={{ height: '300px' }}>
              <Pie
                data={{
                  labels: priorities.map(p => p._id),
                  datasets: [{
                    data: priorities.map(p => p.count),
                    backgroundColor: ['#ef4444', '#f97316', '#f59e0b', '#10b981']
                  }]
                }}
                options={{ maintainAspectRatio: false }}
              />
            </div>
          </div>
          <div className="card">
            <h3 className="section-title">📉 Department Efficiency</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Department</th>
                    <th>Total</th>
                    <th>Resolved</th>
                    <th>Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {departments.map((d, i) => (
                    <tr key={i}>
                      <td>{d._id}</td>
                      <td>{d.total}</td>
                      <td style={{ color: 'var(--green)' }}>{d.resolved}</td>
                      <td>{d.avgRating ? `⭐ ${d.avgRating.toFixed(1)}` : 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Complaints Ledger */}
      {activeTab === 'complaints' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Operative</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {complaints.map(c => (
                <tr key={c._id}>
                  <td>
                    <div className="flex-col">
                      <span className="font-semibold">{c.isAnonymous ? '🕵️ Anonymous' : (c.submittedBy?.name || 'Unknown')}</span>
                      <span className="text-xs text-dimmer">Score: {c.submittedBy?.trustScore || 100}</span>
                    </div>
                  </td>
                  <td>
                    <div className="flex-col">
                      <span className="text-sm font-semibold">{c.title}</span>
                      <span className="text-xs text-dimmer">📍 {c.location}</span>
                    </div>
                  </td>
                  <td><span className="text-xs">{c.category}</span></td>
                  <td><span className={`priority-badge priority-${getPriorityClass(c.priority)}`}>{c.priority}</span></td>
                  <td><span className={`badge ${getStatusBadge(c.status)}`}>{c.status}</span></td>
                  <td>
                    <div className="flex gap-1">
                      <button className="btn btn-outline btn-sm btn-icon" onClick={() => { setSelectedComplaint(c); setChatOpen(true); }} title="Discuss">💬</button>
                      <select
                        className="form-select btn-sm"
                        style={{ width: 'auto', padding: '0.2rem 0.5rem' }}
                        value={c.status}
                        onChange={(e) => updateStatus(c._id, e.target.value)}
                      >
                        <option value="Submitted">Submitted</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Under Review">Under Review</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                      </select>
                      {!c.isFake && (
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => markFake(c._id)} title="Flag Hack">⛔</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* User Management */}
      {activeTab === 'users' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Trust Score</th>
                <th>Complaints</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td className="text-dim">{u.email}</td>
                  <td><span className="badge badge-submitted" style={{ opacity: u.role === 'admin' ? 1 : 0.6 }}>{u.role}</span></td>
                  <td>
                    <span className={u.trustScore < 50 ? 'text-red' : u.trustScore < 80 ? 'text-amber' : 'text-green'}>
                      {u.trustScore}%
                    </span>
                  </td>
                  <td>{u.complaintCount || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Chat / Discussion Modal */}
      <AnimatePresence>
        {chatOpen && selectedComplaint && (
          <div className="modal-backdrop">
            <motion.div className="modal" style={{ maxWidth: '600px' }} initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <div className="modal-header">
                <h3>Moderate Discussion: {selectedComplaint.title}</h3>
                <button className="btn btn-outline btn-sm" onClick={() => { setChatOpen(false); setSelectedComplaint(null); }}>✕</button>
              </div>
              <div className="chat-container" style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: '1rem' }}>
                {selectedComplaint.messages?.map((m, i) => (
                  <div key={i} className={`chat-bubble ${m.senderRole === 'admin' ? 'admin' : 'student'}`}>
                    <div className="bubble-content">{m.text}</div>
                    <div className="bubble-meta">{m.senderName} · {new Date(m.createdAt).toLocaleTimeString()}</div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input className="form-input" placeholder="Type administrative response..." value={msgText} onChange={e => setMsgText(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendAdminMessage()} />
                <button className="btn btn-primary" onClick={sendAdminMessage}>Send</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminCommandCenter;
