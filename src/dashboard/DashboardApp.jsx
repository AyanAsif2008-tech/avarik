import React, { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import '../styles/dash.css';
import { D, AuthProvider, FlashProvider, initTheme, useAuth, useFlash } from './core.jsx';
import { Login, Signup } from './pages/Auth.jsx';
import Overview from './pages/Overview.jsx';
import { Leads, Lead } from './pages/Leads.jsx';
import { Clients, Client } from './pages/Clients.jsx';
import Projects from './pages/Projects.jsx';
import Subscribers from './pages/Subscribers.jsx';
import { Requests, MyProjects } from './pages/ClientArea.jsx';
import Profile from './pages/Profile.jsx';

/** Route guard: signed-in users only, optionally limited to one role (the other role is sent back to the overview). */
function Guard({ role, children }) {
  const { user } = useAuth();
  const { next } = useFlash();
  const wrongRole = user && role && (role === 'admin') !== (user.role === 'admin');
  useEffect(() => { if (wrongRole && role === 'admin') next('error', 'That page is only available to the admin.'); }, [wrongRole]); // eslint-disable-line react-hooks/exhaustive-deps
  if (user === undefined) return null;
  if (!user) return <Navigate to={D + '/login'} replace />;
  if (wrongRole) return <Navigate to={D} replace />;
  return children;
}

/** Login / sign up are for signed-out visitors only. */
function Guest({ children }) {
  const { user } = useAuth();
  if (user === undefined) return null;
  if (user) return <Navigate to={D} replace />;
  return children;
}

function DashboardRoutes() {
  useEffect(() => {
    initTheme();
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'robots'; document.head.appendChild(meta); }
    const old = meta.content; meta.content = 'noindex, nofollow';
    return () => { meta.content = old; };
  }, []);
  const admin = (el) => <Guard role="admin">{el}</Guard>;
  const client = (el) => <Guard role="client">{el}</Guard>;
  return (
    <Routes>
      <Route path="login" element={<Guest><Login /></Guest>} />
      <Route path="signup" element={<Guest><Signup /></Guest>} />
      <Route index element={<Guard><Overview /></Guard>} />
      <Route path="leads" element={admin(<Leads />)} />
      <Route path="leads/:id" element={admin(<Lead />)} />
      <Route path="clients" element={admin(<Clients />)} />
      <Route path="clients/new" element={admin(<Client />)} />
      <Route path="clients/:id" element={admin(<Client />)} />
      <Route path="projects" element={admin(<Projects />)} />
      <Route path="subscribers" element={admin(<Subscribers />)} />
      <Route path="requests" element={client(<Requests />)} />
      <Route path="my-projects" element={client(<MyProjects />)} />
      <Route path="profile" element={<Guard><Profile /></Guard>} />
      <Route path="*" element={<Navigate to={D} replace />} />
    </Routes>
  );
}

export default function DashboardApp() {
  return (
    <FlashProvider>
      <AuthProvider>
        <DashboardRoutes />
      </AuthProvider>
    </FlashProvider>
  );
}
