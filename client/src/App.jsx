import React, { useContext, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Toast from './components/Toast';
import Login from './pages/Login';
import StudentDashboard from './pages/dashboards/StudentWarRoom';
import AdminDashboard from './pages/dashboards/AdminCommandCenter';
import ComplaintForm from './pages/complaints/ComplaintForm';
import MyComplaints from './pages/complaints/MyComplaints';
import TrendingIssues from './pages/TrendingIssues';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading } = useContext(AuthContext);
  if (loading) return (
    <div className="loading-screen">
      <div className="spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
      <div className="loading-logo">EduResolve AI</div>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-3)' }}>Initializing system…</div>
    </div>
  );
  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" />;
  return children;
};

const AppLayout = ({ children, title }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="app-layout">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 99 }}
        />
      )}

      <div className="page-content">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button
              onClick={() => setMobileOpen(o => !o)}
              style={{ background: 'none', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: '1.3rem', display: 'none' }}
              className="mobile-menu-btn"
            >☰</button>
            <span className="topbar-title">{title}</span>
          </div>
          <div className="topbar-actions">
            <div style={{ fontSize: '0.78rem', color: 'var(--text-3)' }}>
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
        </header>
        <main className="main-area">{children}</main>
      </div>

      <Toast />
    </div>
  );
};

const MainApp = () => {
  const { user } = useContext(AuthContext);

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to={user.role === 'admin' ? '/admin' : '/'} />} />

      {/* Student Routes */}
      <Route path="/" element={
        <ProtectedRoute>
          {user?.role === 'admin' ? <Navigate to="/admin" /> :
            <AppLayout title="Dashboard">
              <StudentDashboard />
            </AppLayout>
          }
        </ProtectedRoute>
      } />
      <Route path="/report" element={
        <ProtectedRoute>
          <AppLayout title="Raise Complaint">
            <ComplaintForm />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/my-complaints" element={
        <ProtectedRoute>
          <AppLayout title="My Complaints">
            <MyComplaints />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/trending" element={
        <ProtectedRoute>
          <AppLayout title="Trending Issues">
            <TrendingIssues />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/feedback" element={
        <ProtectedRoute>
          <AppLayout title="Feedback">
            <MyComplaints feedbackOnly />
          </AppLayout>
        </ProtectedRoute>
      } />

      {/* Admin Routes */}
      <Route path="/admin" element={
        <ProtectedRoute adminOnly>
          <AppLayout title="Admin Overview">
            <AdminDashboard />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/complaints" element={
        <ProtectedRoute adminOnly>
          <AppLayout title="All Complaints">
            <AdminDashboard tab="complaints" />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/analytics" element={
        <ProtectedRoute adminOnly>
          <AppLayout title="Analytics">
            <AdminDashboard tab="analytics" />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/trending" element={
        <ProtectedRoute adminOnly>
          <AppLayout title="Trending Issues">
            <TrendingIssues isAdmin />
          </AppLayout>
        </ProtectedRoute>
      } />
      <Route path="/admin/users" element={
        <ProtectedRoute adminOnly>
          <AppLayout title="User Management">
            <AdminDashboard tab="users" />
          </AppLayout>
        </ProtectedRoute>
      } />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <MainApp />
      </Router>
    </AuthProvider>
  );
}
