import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';
import SituationBar from '../components/dashboard/SituationBar';
import StatCard from '../components/common/StatCard';
import ResourceUtilization from '../components/dashboard/ResourceUtilization';
import RecentActivity from '../components/dashboard/RecentActivity';
import MapCanvas from '../components/map/MapCanvas';
import MapLegend from '../components/map/MapLegend';
import Drawer from '../components/common/Drawer';
import IncidentDrawerContent, { IncidentDrawerActions } from '../components/incidents/IncidentDrawerContent';

export default function Dashboard() {
  const navigate = useNavigate();
  const {
    user, incidents, hospitals, resources, hospitalStats, teams, dashboardSummary, lastUpdated, isInitialLoading,
    criticalCount, drawer, openDrawer, closeDrawer,
    assignTeam, updateIncidentStatus,
  } = useApp();

  const summary = dashboardSummary;

  const activeIncidents = incidents.filter(i => String(i.status).toLowerCase() !== 'resolved');
  const activeIncidentCount = summary?.activeIncidents ?? activeIncidents.length;
  const displayedCriticalCount = summary?.criticalIncidents ?? criticalCount;
  const recentIncidents = activeIncidents.slice(0, 4);
  const selectedIncident = drawer.type === 'incident' ? incidents.find(i => i.id === drawer.id) : null;

  const affectedCounts = incidents.map((incident) => incident.affectedPeople ?? incident.affected).filter((value) => Number.isFinite(Number(value)) && value !== null && value !== '');
  const totalAffected = summary
    ? Number(summary.peopleAffected || 0)
    : affectedCounts.length ? affectedCounts.reduce((sum, value) => sum + Number(value), 0) : null;
  const rescueTeams = teams.filter((team) => ['deployed', 'assigned'].includes(String(team.status || team.availability || '').toLowerCase())).length;

  return (
    <>
      <Header
        title={`Good morning, ${user?.name?.trim().split(/\s+/)[0] || 'Operations'}`}
        subtitle="Fictional exercise data for demonstrating disaster response workflows."
      />
      <div className="screen-body">
        <SituationBar
          situation={`${displayedCriticalCount} critical incident${displayedCriticalCount !== 1 ? 's' : ''} and ${activeIncidentCount} active incident${activeIncidentCount !== 1 ? 's' : ''}.`}
          updated={lastUpdated ? `Last refreshed ${lastUpdated}` : 'Awaiting data refresh'}
        />

        {/* Stats Row */}
        <div className="stat-grid">
          <StatCard value={activeIncidentCount} label="Active incidents" />
          <StatCard value={incidents.length} label="Total demo incidents" />
          <StatCard value={displayedCriticalCount} label="Critical incidents" />
          <StatCard value={resources.filter((item) => item.status === 'available').length} label="Demo resources available" />
          <StatCard value={`${rescueTeams} / ${teams.length}`} label="Demo responders active" />
          <StatCard value={totalAffected === null ? '—' : totalAffected.toLocaleString()} label="Simulated people affected" />
          <StatCard value={hospitalStats.total} label="Hospital directory listings" />
        </div>

        {/* Map + Active Incidents */}
        <div className="dash-main">
          <div className="panel">
            <div className="panel-head">
              <h3>Incident map</h3>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <MapLegend />
                <button className="link-btn" onClick={() => navigate('/map')}>Full map →</button>
              </div>
            </div>
            <MapCanvas variant="mini" markerSize={14} />
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Active incidents</h3>
              <button className="link-btn" onClick={() => navigate('/incidents')}>View all →</button>
            </div>
            {isInitialLoading ? (
              <div className="empty-state" role="status">Loading incident records…</div>
            ) : recentIncidents.length === 0 ? (
              <div className="empty-state"><div className="glyph">✓</div>No active incidents.</div>
            ) : (
              recentIncidents.map(inc => (
                <div
                  key={inc.id}
                  className={`incident-row sev-${String(inc.severity).toLowerCase()}`}
                  onClick={() => openDrawer('incident', inc.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => { if (e.key === 'Enter') openDrawer('incident', inc.id); }}
                >
                  <span className="sev-dot" />
                  <div className="body">
                    <div className="type">{inc.title || inc.type}</div>
                    <div className="meta">{inc.id} · {inc.address || inc.location}</div>
                    <div className="status">{inc.team || inc.assignedTeamId ? `Team: ${inc.team || inc.assignedTeamId}` : 'Unassigned'}</div>
                  </div>
                  <span style={{ fontSize: '12px', color: 'var(--ink-muted)', flexShrink: 0 }}>
                    {inc.time || (inc.reportedAt ? new Date(inc.reportedAt).toLocaleTimeString() : 'Recently')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Lower row */}
        <div className="quiet-grid">
          <ResourceUtilization resources={resources} />
          <RecentActivity incidents={incidents} />
        </div>

        {/* Hospital quick stats */}
        <div style={{ marginTop: 'var(--card-gap)' }}>
          <div className="panel">
            <div className="panel-head">
              <h3>Hospital directory</h3>
              <button className="link-btn" onClick={() => navigate('/hospitals')}>View all →</button>
            </div>
            <div className="stat-grid stat-grid-3" style={{ padding: 'var(--card-pad)', margin: 0, border: 'none' }}>
              <StatCard value={hospitalStats.total} label="Facilities listed" />
              <StatCard value={hospitalStats.mapped} label="Mapped locations" />
              <StatCard value="Not connected" label="Live availability" />
            </div>
            {hospitals.slice(0, 4).map(h => (
              <button
                key={h.id}
                type="button"
                className="list-row"
                onClick={() => navigate('/hospitals')}
              >
                <span>{h.name}</span>
                <span style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                  {h.category} · {h.verificationStatus?.replaceAll('-', ' ') || 'unverified'}
                </span>
                <span className="chev">›</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Incident Drawer */}
      <Drawer
        isOpen={drawer.isOpen && drawer.type === 'incident'}
        onClose={closeDrawer}
        title={selectedIncident ? `${selectedIncident.type} — ${selectedIncident.id}` : 'Incident'}
        actions={
          <IncidentDrawerActions
            incident={selectedIncident}
            onAssignTeam={assignTeam}
            onUpdateStatus={updateIncidentStatus}
          />
        }
      >
        <IncidentDrawerContent incident={selectedIncident} />
      </Drawer>
    </>
  );
}
