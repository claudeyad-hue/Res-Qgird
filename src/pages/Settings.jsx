import React from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';

function SettingRow({ label, value, onClick, actionLabel }) {
  return (
    <div className="list-row setting-row">
      <span>{label}</span>
      <div className="setting-row-value">
        <span className="setting-value">{value}</span>
        {actionLabel && <button type="button" className="btn-secondary setting-action" onClick={onClick}>{actionLabel}</button>}
      </div>
    </div>
  );
}

export default function Settings() {
  const { theme, toggleAppearance, dataSources, resetDemoData } = useApp();
  const themeLabel = theme === 'dark' ? 'Dark' : theme === 'light' ? 'Light' : 'System default';
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Browser default';
  const sourceRows = Object.entries(dataSources || {});

  return (
    <>
      <Header title="Settings" subtitle="Review console preferences and operational data connections." />
      <div className="screen-body">
        <div className="settings-content">
          <section className="panel settings-panel">
            <div className="panel-head"><h3>Appearance</h3></div>
            <SettingRow label="Theme" value={themeLabel} actionLabel={theme === 'dark' ? 'Switch to light' : 'Switch to dark'} onClick={toggleAppearance} />
            <SettingRow label="Time zone" value={timeZone} />
          </section>

          <section className="panel settings-panel">
            <div className="panel-head"><h3>Data connections</h3></div>
            <SettingRow label="Operational mode" value="Local simulated demonstration" />
            <SettingRow label="Emergency API" value="Not connected" />
            {sourceRows.map(([name, source]) => <SettingRow key={name} label={`${name[0].toUpperCase()}${name.slice(1)}`} value={source} />)}
            <p className="settings-help">Simulation actions stay in this browser. Hospital directory entries are source listings; live capacity is unknown.</p>
          </section>

          <section className="panel settings-panel">
            <div className="panel-head"><h3>Demo data</h3></div>
            <SettingRow label="Incidents, resources and teams" value="Saved in this browser" />
            <SettingRow label="Restore original fictional samples" value="This resets local demo edits" actionLabel="Reset demo data" onClick={() => { if (window.confirm('Reset incidents, resources, and responder records to the original fictional samples?')) resetDemoData(); }} />
          </section>

          <section className="panel settings-panel">
            <div className="panel-head"><h3>About</h3></div>
            <SettingRow label="Frontend build" value={import.meta.env.PROD ? 'Production' : 'Development'} />
          </section>
        </div>
      </div>
    </>
  );
}
