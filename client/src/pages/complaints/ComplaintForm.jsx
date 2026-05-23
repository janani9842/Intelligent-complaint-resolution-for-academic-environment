import React, { useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../../context/AuthContext';
import api from '../../api/axios';

const CATEGORIES = ['Hostel / Mess', 'Lab / Equipment', 'Transport', 'Academics', 'IT / Network', 'Finance / Fee', 'Maintenance', 'General'];

const ComplaintForm = () => {
  const { user, addNotification } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileRef = useRef();

  const [form, setForm] = useState({
    title: '', category: 'Hostel / Mess', description: '', location: '', isAnonymous: false
  });
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successData, setSuccessData] = useState(null);
  const [duplicateInfo, setDuplicateInfo] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  // Voice-to-text
  const toggleVoice = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { addNotification('Speech recognition not supported in this browser', 'warning'); return; }
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.start();
    setIsListening(true);
    rec.onresult = (e) => {
      const t = e.results[0][0].transcript;
      set('description', form.description + (form.description ? ' ' : '') + t);
      setIsListening(false);
      addNotification('Voice captured successfully!', 'success');
    };
    rec.onerror = rec.onend = () => setIsListening(false);
  };

  // Image upload
  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { addNotification('Image must be under 5MB', 'error'); return; }
    setImage(file);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  // AI Priority Preview
  const getPriorityPreview = () => {
    const text = form.description.toLowerCase();
    if (/urgent|dangerous|emergency|fire|injury|hazard|severe/.test(text)) return { p: 'Critical', c: 'var(--red)' };
    if (/not working|broken|failed|damage/.test(text)) return { p: 'High', c: 'var(--orange)' };
    if (/problem|issue|need/.test(text)) return { p: 'Medium', c: 'var(--amber)' };
    return { p: 'Low', c: 'var(--green)' };
  };

  const preview = form.description.length > 10 ? getPriorityPreview() : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true); setDuplicateInfo(null);

    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (image) fd.append('image', image);

      const res = await api.post('/complaints', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSuccessData(res.data);
      addNotification('Complaint submitted successfully!', 'success');
    } catch (err) {
      if (err.response?.status === 409) {
        setDuplicateInfo(err.response.data);
      } else {
        setError(err.response?.data?.message || 'Failed to submit complaint');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '0 auto' }}>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>

        {/* Header */}
        <div style={{ marginBottom: '1.5rem' }}>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/')}>← Back</button>
        </div>

        {/* Duplicate Warning */}
        {duplicateInfo && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
            className="card mb-3"
            style={{ border: '1px solid rgba(245,158,11,0.4)', background: 'rgba(245,158,11,0.06)' }}
          >
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '1.5rem' }}>⚠️</span>
              <div>
                <div style={{ fontWeight: 700, marginBottom: '4px', color: 'var(--amber)' }}>Similar Complaint Already Exists</div>
                <p style={{ color: 'var(--text-2)', fontSize: '0.875rem', marginBottom: '0.75rem' }}>
                  {duplicateInfo.message}. Trending score: <strong style={{ color: 'var(--amber)' }}>#{duplicateInfo.trendingScore}</strong>
                </p>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => navigate('/trending')}>View Trending</button>
                  <button className="btn btn-sm" style={{ background: 'rgba(245,158,11,0.2)', color: 'var(--amber)', border: '1px solid rgba(245,158,11,0.3)' }}
                    onClick={() => setDuplicateInfo(null)}>Submit Anyway</button>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Form */}
        <div className="card">
          <div style={{ marginBottom: '1.75rem', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📝</div>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.3rem', fontWeight: 700 }}>Raise New Complaint</h2>
            <p style={{ color: 'var(--text-2)', fontSize: '0.85rem', marginTop: '4px' }}>AI will auto-route, classify & prioritize your complaint</p>
          </div>

          {error && (
            <div style={{ padding: '0.875rem', marginBottom: '1rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '10px', color: 'var(--red)', fontSize: '0.875rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

            {/* Title */}
            <div className="form-group">
              <label className="form-label">Complaint Title *</label>
              <input className="form-input" type="text" required placeholder="Brief summary of the issue"
                value={form.title} onChange={e => set('title', e.target.value)} />
            </div>

            {/* Category + Location */}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Category *</label>
                <select className="form-select" value={form.category} onChange={e => set('category', e.target.value)}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location / Area *</label>
                <input className="form-input" type="text" required placeholder="e.g. Block-A, Room 302"
                  value={form.location} onChange={e => set('location', e.target.value)} />
              </div>
            </div>

            {/* Description + Voice */}
            <div className="form-group">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label className="form-label" style={{ margin: 0 }}>Description * <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>(or use voice)</span></label>
                <button type="button" onClick={toggleVoice}
                  className={`voice-btn ${isListening ? 'listening' : ''}`}>
                  <span className="voice-dot" />
                  {isListening ? 'Listening…' : '🎙 Voice Input'}
                </button>
              </div>
              <textarea className="form-textarea" rows={5} required
                placeholder="Describe the issue in detail. Use keywords like 'urgent', 'dangerous', 'broken' to help AI prioritize…"
                value={form.description} onChange={e => set('description', e.target.value)} />
              {preview && (
                <div style={{ marginTop: '6px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: 'var(--text-3)' }}>🤖 AI Priority Preview:</span>
                  <span style={{ color: preview.c, fontWeight: 700 }}>{preview.p}</span>
                </div>
              )}
            </div>

            {/* Anonymous Toggle */}
            <div className="anon-toggle" onClick={() => set('isAnonymous', !form.isAnonymous)}>
              <div className={`anon-check ${form.isAnonymous ? 'on' : ''}`}>{form.isAnonymous ? '✓' : ''}</div>
              <div>
                <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>🕵️ Submit Anonymously</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-2)' }}>Your name will be hidden from public view. Admin can still track internally.</div>
              </div>
            </div>

            {/* Image Upload */}
            <div className="form-group">
              <label className="form-label">📎 Attach Proof Image (optional, max 5MB)</label>
              <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImage} />
              <div
                onClick={() => fileRef.current.click()}
                style={{
                  border: '2px dashed var(--border)', borderRadius: '10px', padding: '1.25rem',
                  textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s',
                  background: imagePreview ? 'transparent' : 'var(--surface)'
                }}
              >
                {imagePreview ? (
                  <div>
                    <img src={imagePreview} alt="preview" style={{ maxHeight: '160px', borderRadius: '8px', marginBottom: '8px' }} />
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>Click to change</div>
                  </div>
                ) : (
                  <div style={{ color: 'var(--text-3)', fontSize: '0.875rem' }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '6px' }}>📷</div>
                    Click to upload image proof
                  </div>
                )}
              </div>
            </div>

            {/* Submit */}
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
              {loading ? <><span className="spinner" /> Analyzing &amp; Submitting…</> : '🚀 Submit Complaint'}
            </button>

          </form>
        </div>
      </motion.div>

      {/* Success Modal */}
      <AnimatePresence>
        {successData && (
          <div className="modal-backdrop">
            <motion.div className="modal" initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '3rem', marginBottom: '0.75rem' }}>✅</div>
                <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '1.2rem', fontWeight: 700, marginBottom: '4px' }}>
                  Complaint Submitted!
                </h3>
                <p style={{ color: 'var(--text-2)', fontSize: '0.875rem' }}>AI has analyzed and routed your complaint</p>
              </div>

              <div style={{ background: 'var(--surface)', borderRadius: '12px', padding: '1.25rem', marginBottom: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[
                  { label: 'Routed To', value: successData.complaint?.assignedDept },
                  { label: 'Priority', value: successData.complaint?.priority },
                  { label: 'SLA Deadline', value: successData.complaint?.slaDeadline ? new Date(successData.complaint.slaDeadline).toLocaleString('en-IN') : 'N/A' },
                ].map(r => (
                  <div key={r.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
                    <span style={{ color: 'var(--text-2)' }}>{r.label}</span>
                    <strong>{r.value}</strong>
                  </div>
                ))}
              </div>

              {successData.autoReply && (
                <div style={{ padding: '1rem', marginBottom: '1.25rem', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: '10px', fontSize: '0.875rem', color: 'var(--text-2)', lineHeight: 1.6 }}>
                  <strong style={{ color: 'var(--primary-light)', display: 'block', marginBottom: '4px' }}>🤖 Auto-Reply:</strong>
                  {successData.autoReply}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button className="btn btn-outline" style={{ flex: 1 }} onClick={() => { setSuccessData(null); setForm({ title: '', category: 'Hostel / Mess', description: '', location: '', isAnonymous: false }); setImage(null); setImagePreview(null); }}>
                  Raise Another
                </button>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={() => navigate('/my-complaints')}>
                  View My Complaints →
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ComplaintForm;
