import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';
import IncidentFilters from '../components/incidents/IncidentFilters';
import IncidentTable from '../components/incidents/IncidentTable';
import ReportIncidentModal from '../components/incidents/ReportIncidentModal';
import Drawer from '../components/common/Drawer';
import IncidentDrawerContent, { IncidentDrawerActions } from '../components/incidents/IncidentDrawerContent';
import RecordEditorModal from '../components/common/RecordEditorModal';
import ConfirmActionModal from '../components/common/ConfirmActionModal';
import { canManageRecords, canDeleteRecords } from '../utils/recordPermissions.js';

export default function Incidents() {
  const {
    incidents,
    drawer, openDrawer, closeDrawer,
    assignTeam, updateIncidentStatus,
    isReportModalOpen, openReportModal, closeReportModal,
    reportIncident,
    isInitialLoading,
    dataSources,
    user,
    userLocation,
    updateRecord, deleteRecord,
  } = useApp();

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const canEdit = canManageRecords('incidents', user);
  const canDelete = canDeleteRecords('incidents', user);

  const filtered = useMemo(() => {
    return incidents.filter(inc => {
      const s = String(inc.severity || '').toLowerCase();
      const st = String(inc.status || '').toLowerCase();
      const matchesSev =
        filter === 'all' ||
        s === filter.toLowerCase() ||
        (filter === 'resolved' && st === 'resolved');

      const q = search.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (inc.type && inc.type.toLowerCase().includes(q)) ||
        (inc.title && inc.title.toLowerCase().includes(q)) ||
        (inc.address && inc.address.toLowerCase().includes(q)) ||
        (inc.location && inc.location.toLowerCase().includes(q)) ||
        (inc.id && inc.id.toLowerCase().includes(q));

      return matchesSev && matchesSearch;
    });
  }, [incidents, filter, search]);

  const selectedIncident = drawer.type === 'incident'
    ? incidents.find(i => i.id === drawer.id)
    : null;

  return (
    <>
      <Header
        title="Incidents"
        subtitle="Track and coordinate active emergencies."
      />
      <div className="screen-body">
        <IncidentFilters
          activeFilter={filter}
          onFilterChange={setFilter}
          searchQuery={search}
          onSearchChange={setSearch}
          onReportClick={openReportModal}
          canReport={['admin', 'operator', 'responder'].includes(String(user?.role || '').toLowerCase())}
        />
        {isInitialLoading ? (
          <div className="empty-state" role="status">Loading incident records…</div>
        ) : dataSources.incidents === 'unavailable' ? (
          <div className="empty-state" role="alert">Incident records could not be loaded from the service. Refresh to try again.</div>
        ) : (
          <IncidentTable
            incidents={filtered}
            onSelectIncident={id => openDrawer('incident', id)}
          />
        )}
      </div>

      {/* Incident Detail Drawer */}
      <Drawer
        isOpen={drawer.isOpen && drawer.type === 'incident'}
        onClose={closeDrawer}
        title={selectedIncident ? `${selectedIncident.type} — ${selectedIncident.id}` : 'Incident'}
        actions={
          <>
          <IncidentDrawerActions
            incident={selectedIncident}
            onAssignTeam={assignTeam}
            onUpdateStatus={updateIncidentStatus}
            userLocation={userLocation}
          />
          {selectedIncident && canEdit && <button type="button" className="btn-secondary" onClick={() => setEditing(selectedIncident)}>Edit incident</button>}
          {selectedIncident && canDelete && <button type="button" className="btn-danger" onClick={() => setDeleting(selectedIncident)}>Delete incident</button>}
          </>
        }
      >
        <IncidentDrawerContent incident={selectedIncident} userLocation={userLocation} />
      </Drawer>

      {/* Report Incident Modal */}
      <ReportIncidentModal
        isOpen={isReportModalOpen}
        onClose={closeReportModal}
        onSubmit={reportIncident}
      />
      <RecordEditorModal key={`incident-${editing?.id || 'closed'}`} entity="incidents" record={editing} open={Boolean(editing)} onClose={() => setEditing(null)} onSave={(payload) => updateRecord('incidents', editing.id, payload)} />
      <ConfirmActionModal open={Boolean(deleting)} title="Delete incident?" message={deleting ? `Permanently delete ${deleting.id} — ${deleting.title || deleting.type}? Related incident updates will be removed.` : ''} onCancel={() => setDeleting(null)} onConfirm={async () => { await deleteRecord('incidents', deleting.id); setDeleting(null); closeDrawer(); }} />
    </>
  );
}
