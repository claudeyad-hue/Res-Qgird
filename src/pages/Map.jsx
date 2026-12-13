import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Header from '../components/layout/Header';
import DisasterMap from '../components/map/DisasterMap';
import IncidentMapFilters from '../components/map/IncidentMapFilters';
import MapLegend from '../components/map/MapLegend';
import Drawer from '../components/common/Drawer';
import IncidentDrawerContent, { IncidentDrawerActions } from '../components/incidents/IncidentDrawerContent';
import HospitalDrawer from '../components/hospitals/HospitalDrawer';
import ReportIncidentMapModal from '../components/map/ReportIncidentMapModal';

export default function MapPage() {
  const {
    incidents,
    hospitals,
    drawer,
    closeDrawer,
    assignTeam,
    updateIncidentStatus,
    reportIncident,
    isReportModalOpen,
    openReportModal,
    closeReportModal,
    selectedMapPoint,
    setSelectedMapPoint,
    isPickingLocation,
    setIsPickingLocation,
    userLocation,
  } = useApp();

  // Search & Filter State
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timeRangeFilter, setTimeRangeFilter] = useState('all');

  const selectedIncident = drawer.type === 'incident' ? incidents.find((i) => i.id === drawer.id) : null;
  const selectedHospital = drawer.type === 'hospital' ? hospitals.find((h) => h.id === drawer.id) : null;

  const handleResetFilters = () => {
    setSearch('');
    setActiveFilter('all');
    setSeverityFilter('all');
    setStatusFilter('all');
    setTimeRangeFilter('all');
  };

  const handlePickOnMap = (coords) => {
    setIsPickingLocation(false);
    if (coords) {
      setSelectedMapPoint(coords);
      openReportModal(coords);
    }
  };

  return (
    <>
      <Header
        title="Emergency Map"
        subtitle="Map fictional exercise incidents, responder teams and directory listings. Markers are not live."
      />

      {/* Interactive Search & Filter Controls (Section J) */}
      <IncidentMapFilters
        searchQuery={search}
        onSearchChange={setSearch}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        severityFilter={severityFilter}
        onSeverityFilterChange={setSeverityFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        timeRangeFilter={timeRangeFilter}
        onTimeRangeFilterChange={setTimeRangeFilter}
        onReportClick={() => openReportModal()}
        canReport
        onResetFilters={handleResetFilters}
      />

      {/* Legend Toolbar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px var(--space-page)',
          background: 'var(--surface-2)',
          borderBottom: '1px solid var(--line)',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <MapLegend />
        <span style={{ fontSize: '11.5px', color: 'var(--ink-muted)' }}>
          Demo markers are fictional. Route controls show map directions only; they do not dispatch responders.
        </span>
      </div>

      {/* Real Interactive Leaflet Disaster Map (Section C, K, S, T) */}
      <DisasterMap
        variant="full"
        searchQuery={search}
        activeFilter={activeFilter}
        severityFilter={severityFilter}
        statusFilter={statusFilter}
        timeRangeFilter={timeRangeFilter}
        onPickLocation={handlePickOnMap}
        isPickingLocation={isPickingLocation}
      />

      {/* Incident Detail Drawer (Section I, O, P) */}
      <Drawer
        isOpen={drawer.isOpen && drawer.type === 'incident'}
        onClose={closeDrawer}
        scrim="mobile-only"
        title={selectedIncident ? `${selectedIncident.type} — ${selectedIncident.id}` : 'Incident'}
        actions={
          <IncidentDrawerActions
            incident={selectedIncident}
            onAssignTeam={assignTeam}
            onUpdateStatus={updateIncidentStatus}
            userLocation={userLocation}
          />
        }
      >
        <IncidentDrawerContent incident={selectedIncident} userLocation={userLocation} />
      </Drawer>

      {/* Hospital Drawer */}
      <HospitalDrawer
        hospital={selectedHospital}
        isOpen={drawer.isOpen && drawer.type === 'hospital'}
        onClose={closeDrawer}
        scrim="mobile-only"
        alreadyRequested={false}
        canRequestTransfer={false}
      />

      {/* Report Incident Modal (Section L) */}
      <ReportIncidentMapModal
        isOpen={isReportModalOpen}
        onClose={closeReportModal}
        onSubmit={reportIncident}
        initialCoords={selectedMapPoint}
        userLocation={userLocation}
        onPickOnMap={() => setIsPickingLocation(true)}
      />
    </>
  );
}
