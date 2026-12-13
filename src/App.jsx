import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/layout/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import MapPage from './pages/Map';
import Incidents from './pages/Incidents';
import Resources from './pages/Resources';
import Hospitals from './pages/Hospitals';
import Ambulances from './pages/Ambulances';
import Teams from './pages/Teams';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Register from './pages/Register';
import AuthCallback from './pages/AuthCallback';
import AuthAction from './pages/AuthAction';
import AccountRequests from './pages/AccountRequests';
import './styles/global.css';

function ProtectedLayout() {
  const { user, authLoading } = useApp();
  const location = useLocation();
  if (authLoading) return <main className="auth-screen" role="status">Checking your sign-in…</main>;
  if (!user || user.role !== 'admin') return <Navigate to="/dashboard" state={{ from: location }} replace />;
  return <Layout />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/dashboard" replace />} />
      <Route path="/staff/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/forgot-password" element={<AuthAction mode="forgot" />} />
      <Route path="/reset-password" element={<AuthAction mode="reset" />} />
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/incidents" element={<Incidents />} />
        <Route path="/resources" element={<Resources />} />
        <Route path="/teams" element={<Teams />} />
        <Route path="/hospitals" element={<Hospitals />} />
        <Route path="/ambulances" element={<Ambulances />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route element={<ProtectedLayout />}>
        <Route path="/account-requests" element={<AccountRequests />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
