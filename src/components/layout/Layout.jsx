import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Toast from '../common/Toast';
import { useApp } from '../../context/AppContext';

export default function Layout() {
  const { isInitialLoading } = useApp();
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <div className="backend-preview-notice" role="note">
          <strong>SIMULATED DEMONSTRATION</strong>
          <span>Incidents, responder status and resource quantities are fictional and saved only in this browser. No emergency report or dispatch is sent.</span>
        </div>
        {isInitialLoading && <div className="global-loading" role="status">Loading operational records…</div>}
        <Outlet />
      </main>
      <Toast />
    </div>
  );
}
