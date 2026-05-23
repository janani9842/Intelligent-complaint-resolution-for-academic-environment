import React, { useState, useEffect, useContext } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import api from '../api/axios';

const TrendingIssues = ({ isAdmin = false }) => {
  const { addNotification } = useContext(AuthContext);
  const [trending, setTrending] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchTrending(); }, []);

  const fetchTrending = async () => {
    try {
      const endpoint = isAdmin ? '/admin/analytics/trending' : '/complaints/trending';
      const res = await api.get(endpoint);
      setTrending(res.data);
    } catch {
      addNotification('Failed to load trending issues', 'error');
    } finally {
      setLoading(false);
    }
  };

  const getHeatColor = (score, max) => {
    const ratio = score / (max || 1);
    if (ratio > 0.7) return { bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.35)', color: 'var(--red)', icon: '🔥' };
    if (ratio > 0.4) return { bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', color: 'var(--amber)', icon: '⚡' };
    return { bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)', color: 'var(--primary-light)', icon: '📌' };
  };

  const maxCount = isAdmin
    ? Math.max(...trending.map(t => t.trendingScore || 1), 1)
    : Math.max(...trending.map(t => t.count || 1), 1);

  if (loading) return (
    <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-3)' }}>
      <div className="spinner" style={{ margin: '0 auto 1rem', width: 28, height: 28 }} />
      Loading trending data…
    </div>
  );

  return (
    <div>
      {/* Banner */}
      <motion.div className="card mb-4"
        style={{ background: 'linear-gradient(135deg, rgba(239,68,68,0.08), rgba(245,158,11,0.05))', border: '1px solid rgba(239,68,68,0.2)' }}
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '2.5rem' }}>🔥</span>
          <div>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.2rem', fontWeight: 700 }}>Trending Issues</h2>
            <p style={{ color: 'var(--text-2)', fontSize: '0.875rem', marginTop: '2px' }}>
              Most reported problems across campus. Upvoting trending issues helps administration prioritize.
            </p>
          </div>
        </div>
      </motion.div>

      {trending.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📭</div>
          <h3>No trending issues yet</h3>
          <p style={{ color: 'var(--text-2)', marginTop: '0.5rem', fontSize: '0.875rem' }}>As complaints accumulate, trending patterns will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {trending.map((item, i) => {
            const count = isAdmin ? (item.trendingScore || 1) : (item.count || 1);
            const heat = getHeatColor(count, maxCount);
            const category = isAdmin ? item.category : item._id?.category;
            const location = isAdmin ? item.location : item._id?.location;
            const title = isAdmin ? item.title : item.latestTitle;
            const pct = Math.round((count / maxCount) * 100);

            return (
              <motion.div key={i}
                className="card"
                style={{ border: `1px solid ${heat.border}`, background: heat.bg }}
                initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                  {/* Rank */}
                  <div style={{
                    width: 40, height: 40, borderRadius: '10px', background: 'var(--surface)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '1.1rem', fontWeight: 800, color: heat.color, flexShrink: 0
                  }}>
                    #{i + 1}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '1rem' }}>{heat.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>{title || 'Multiple Complaints'}</span>
                      {isAdmin && item.priority && (
                        <span className={`priority-badge priority-${item.priority?.toLowerCase()}`}>{item.priority}</span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-2)', display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                      {category && <span>🏷 {category}</span>}
                      {location && <span>📍 {location}</span>}
                      {isAdmin && item.status && <span className={`badge ${item.status?.includes('Resolved') ? 'badge-resolved' : 'badge-submitted'}`}>{item.status}</span>}
                    </div>

                    {/* Heat Bar */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ flex: 1, height: '6px', background: 'var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
                        <motion.div
                          style={{ height: '100%', background: heat.color, borderRadius: '6px' }}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: i * 0.06 + 0.2, duration: 0.5 }}
                        />
                      </div>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: heat.color, flexShrink: 0 }}>
                        {count} report{count !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Legend */}
      <div className="card mt-2" style={{ marginTop: '1.5rem' }}>
        <div className="section-title" style={{ marginBottom: '0.75rem' }}>📊 Heat Legend</div>
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', fontSize: '0.825rem', color: 'var(--text-2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>🔥</span> Critical (70%+ frequency)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>⚡</span> High (40–70% frequency)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}><span>📌</span> Moderate (below 40%)</div>
        </div>
      </div>
    </div>
  );
};

export default TrendingIssues;
