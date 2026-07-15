import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Sidebar from './components/layout/Sidebar.jsx';
import PageWrapper from './components/layout/PageWrapper.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Contacts from './pages/Contacts.jsx';
import ContactDetail from './pages/ContactDetail.jsx';
import Pipeline from './pages/Pipeline.jsx';
import Tasks from './pages/Tasks.jsx';
import Team from './pages/Team.jsx';
import Settings from './pages/Settings.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import api from './lib/api.js';

const PAGE_TITLES = {
  '/': { title: 'Dashboard', subtitle: 'Your team at a glance' },
  '/contacts': { title: 'Contacts', subtitle: 'Manage your relationships' },
  '/pipeline': { title: 'Pipeline', subtitle: 'Drag deals through your sales stages' },
  '/tasks': { title: 'Tasks', subtitle: 'Follow-ups and to-dos across your team' },
  '/team': { title: 'Team', subtitle: 'Manage who has access to this workspace' },
  '/settings': { title: 'Settings', subtitle: 'Your profile and workspace' }
};

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = loading, null = logged out
  const location = useLocation();

  const refreshUser = useCallback(async () => {
    const r = await api.get('/auth/me');
    setUser(r.data.user);
    return r.data.user;
  }, []);

  useEffect(() => {
    api.get('/auth/me')
      .then(r => setUser(r.data.user))
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FAFAFA' }}>
        <div className="w-7 h-7 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={setUser} />} />
        <Route path="/register" element={<Register onLogin={setUser} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const pathKey = location.pathname === '/'
    ? '/'
    : Object.keys(PAGE_TITLES).find(k => k !== '/' && location.pathname.startsWith(k)) || '/';
  const meta = PAGE_TITLES[pathKey] || {};

  return (
    <AuthProvider value={{ user, setUser, refreshUser }}>
      <div className="flex min-h-screen">
        <Sidebar user={user} />
        <main className="flex-1 ml-[220px]">
          <PageWrapper title={meta.title} subtitle={meta.subtitle}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/contacts" element={<Contacts />} />
              <Route path="/contacts/:id" element={<ContactDetail />} />
              <Route path="/pipeline" element={<Pipeline />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/team" element={<Team />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageWrapper>
        </main>
      </div>
    </AuthProvider>
  );
}
