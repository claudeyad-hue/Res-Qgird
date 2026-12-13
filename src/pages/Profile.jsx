import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';

const roleLabels = {
  admin: 'Administrator',
  government_authority: 'Government authority',
  police: 'Police',
  fire_department: 'Fire department',
  rescue_team: 'Rescue team',
  volunteer: 'Volunteer',
  operator: 'Operations operator',
  responder: 'Field responder',
  medical: 'Medical operator',
  hospital_admin: 'Hospital administrator',
  viewer: 'Read-only viewer',
};

export default function Profile() {
  const { user, avatarInitials, signOut } = useApp();
  const navigate = useNavigate();
  const rows = [
    ['Name', user?.name],
    ['Email', user?.email],
    ['Phone', user?.phone],
    ['Role', roleLabels[user?.role] || user?.role],
    ['Organization', user?.organization],
  ].filter(([, value]) => value);

  return (
    <>
      <Header title="Profile" subtitle="Your ResQGrid account details." />
      <div className="screen-body">
        <section className="panel profile-panel" aria-label="Account profile">
          <div className="profile-summary">
            <div className="profile-initials" aria-hidden="true">{avatarInitials}</div>
            <div>
              <h2>{user?.name || 'Preview mode'}</h2>
              <p>{roleLabels[user?.role] || user?.role || 'Unauthenticated preview'}</p>
            </div>
          </div>
          <div className="profile-details">
            {rows.map(([label, value]) => <div key={label} className="kv"><span>{label}</span><span>{value}</span></div>)}
            {user?.role === 'hospital_admin' && (
              <div className="kv"><span>Assigned hospital IDs</span><span>{user.hospitalIds?.join(', ') || 'No facilities assigned'}</span></div>
            )}
          </div>
          <div className="profile-details"><button className="header-sign-out" type="button" onClick={() => { void signOut().finally(() => navigate('/login', { replace: true })); }}>Sign out</button></div>
        </section>
      </div>
    </>
  );
}
