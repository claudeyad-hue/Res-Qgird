import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';
import RecordEditorModal from '../components/common/RecordEditorModal';
import ConfirmActionModal from '../components/common/ConfirmActionModal';
import { canManageRecords, canDeleteRecords } from '../utils/recordPermissions.js';

export default function Teams() {
  const { teams, user, isInitialLoading, dataSources, createRecord, updateRecord, deleteRecord } = useApp();
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const canManage = canManageRecords('teams', user);
  const canDelete = canDeleteRecords('teams', user);
  const visible = useMemo(() => teams.filter((team) => `${team.teamCode} ${team.name} ${team.type} ${team.location}`.toLowerCase().includes(search.trim().toLowerCase())), [teams, search]);

  return <>
    <Header title="Response teams" subtitle="Manage teams and their availability in the connected PostgreSQL service." />
    <div className="screen-body">
      <div className="crud-toolbar">
        <label>Search teams<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, type, code or location" /></label>
        {canManage && <button type="button" className="btn-primary" onClick={() => setAdding(true)}>Create team</button>}
      </div>
      {isInitialLoading ? <div className="empty-state" role="status">Loading response teams…</div> : dataSources.teams === 'unavailable' ? <div className="empty-state" role="alert">Teams could not be loaded from the API. Refresh to try again.</div> : !visible.length ? <div className="empty-state" role="status">No response teams found.</div> : <div className="table-responsive"><table className="team-table"><thead><tr><th>Code</th><th>Name</th><th>Type</th><th>Location</th><th>Status</th><th>Contact</th>{canManage && <th>Actions</th>}</tr></thead><tbody>{visible.map((team) => <tr key={team.id || team.teamCode}><td data-label="Code">{team.teamCode || team.id}</td><td data-label="Name">{team.name}</td><td data-label="Type">{team.type}</td><td data-label="Location">{team.location || team.address || '—'}</td><td data-label="Status">{team.availability || team.status}</td><td data-label="Contact">{team.contact || '—'}</td>{canManage && <td data-label="Actions"><div className="crud-actions"><button className="btn-secondary" type="button" onClick={() => setEditing(team)}>Edit</button>{canDelete && <button className="btn-danger" type="button" onClick={() => setDeleting(team)}>Delete</button>}</div></td>}</tr>)}</tbody></table></div>}
    </div>
    <RecordEditorModal key={`team-${editing?.id || (adding ? 'new' : 'closed')}`} entity="teams" record={editing} open={adding || Boolean(editing)} onClose={() => { setAdding(false); setEditing(null); }} onSave={(payload) => adding ? createRecord('teams', payload) : updateRecord('teams', editing.teamCode || editing.id, payload)} />
    <ConfirmActionModal open={Boolean(deleting)} title="Delete response team?" message={deleting ? `Delete ${deleting.name}? Incident team references will be cleared by the database relationship.` : ''} onCancel={() => setDeleting(null)} onConfirm={async () => { await deleteRecord('teams', deleting.teamCode || deleting.id); setDeleting(null); }} />
  </>;
}
