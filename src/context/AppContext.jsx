import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { INITIAL_HOSPITALS } from '../data/initialData';
import { DEMO_INITIAL_DATA, mutateDemoCollection, readDemoData, writeDemoData } from '../data/demoData.js';
import authApiService from '../services/authApiService.js';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';

const AppContext = createContext(null);

// Complete emergency incident response workflow (Section O)
// REPORT -> VERIFY -> ASSIGN RESPONSE TEAM -> RESCUE DISPATCHED -> IN PROGRESS -> RESOLVED
const WORKFLOW_ORDER = [
  'Reported',
  'Verified',
  'Assigned',
  'Rescue Dispatched',
  'In Progress',
  'Resolved',
];

const LEGACY_STATUS_MAP = {
  unassigned: 'Reported',
  'in-progress': 'In Progress',
  resolved: 'Resolved',
};

function readPreference(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : stored;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => isSupabaseConfigured);

  // Appearance & Theme State ('system' | 'light' | 'dark')
  const [theme, setTheme] = useState(() => {
    const saved = readPreference('resquard_theme', 'system');
    return ['system', 'light', 'dark'].includes(saved) ? saved : 'system';
  });

  // Data Collections
  const [incidents, setIncidents] = useState(() => readDemoData().incidents);
  const [teams, setTeams] = useState(() => readDemoData().teams);
  const zones = [];
  const [resources, setResources] = useState(() => readDemoData().resources);
  const hospitals = INITIAL_HOSPITALS;
  const ambulances = [];
  const dashboardSummary = null;
  const dataSources = {
    incidents: 'simulated demo data', teams: 'simulated demo data', hospitals: 'source directory; availability unknown', ambulances: 'availability unknown', resources: 'simulated demo data', zones: 'not connected',
  };

  // User GPS Location (Section D & Z: strictly null until user clicks Locate Me)
  const [userLocation, setUserLocation] = useState(null);

  // Real-Time Polling & Telemetry State (Section W)
  const [lastUpdated] = useState('Demo data loaded locally');
  const isPolling = false;
  const [isInitialLoading] = useState(false);

  // Drawer & Modal State
  const [drawer, setDrawer] = useState({ isOpen: false, type: null, id: null });
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [selectedMapPoint, setSelectedMapPoint] = useState(null);
  const [isPickingLocation, setIsPickingLocation] = useState(false);

  // Toast Notification State
  const [toast, setToast] = useState({ show: false, message: '' });

  // Map Filter & Layer State (Section S)
  const [mapLayers, setMapLayers] = useState({
    incidents: true,
    hospitals: true,
    hospitals_government: true,
    hospitals_private: true,
    hospitals_unclassified: true,
    hospital_emergency_listed: false,
    teams: true,
    zones: true,
    density: false,
    shelters: false,
    resources: true,
    ambulances: true,
    incident_fire: true,
    incident_flood: true,
    incident_earthquake: true,
    incident_landslide: true,
    incident_collapse: true,
    incident_road: true,
    incident_industrial: true,
    incident_chemical: true,
    incident_missing: true,
    incident_unverified: true,
    zones_flood: true,
    zones_evacuation: true,
    zones_hazard: true,
    weatherObservations: true,
  });
  const [mapZoom, setMapZoom] = useState(1);
  const [mapSearch, setMapSearch] = useState('');

  // Toast Helper
  const showToast = useCallback((message) => {
    setToast({ show: true, message });
  }, []);

  const signIn = useCallback(async (email, password) => {
    const account = await authApiService.login(email, password);
    setUser(account);
    return account;
  }, []);

  const signOut = useCallback(async () => {
    try { await authApiService.logout(); } catch { /* Local sign-out still proceeds if the API is unreachable. */ }
    finally {
      setUser(null);
    }
  }, []);

  const refreshEntity = useCallback(async (entity) => {
    const data = readDemoData();
    const records = { incidents: data.incidents, teams: data.teams, resources: data.resources }[entity];
    const setters = { incidents: setIncidents, teams: setTeams, resources: setResources };
    if (!setters[entity]) throw new Error(`${entity} is not editable in this demonstration.`);
    setters[entity](records);
    return records;
  }, []);

  const mutateRecord = useCallback(async (operation, entity, id, payload) => {
    const setters = { incidents: setIncidents, teams: setTeams, resources: setResources };
    const current = { incidents, teams, resources }[entity];
    if (!setters[entity] || !Array.isArray(current)) throw new Error(`${entity} is read-only in this demonstration.`);
    const { records, saved } = mutateDemoCollection(current, operation, entity, id, payload);
    setters[entity](records);
    const labels = { incidents: 'Incident', resources: 'Resource', teams: 'Team' };
    showToast(`${labels[entity]} ${operation === 'remove' ? 'deleted' : operation === 'create' ? 'added' : 'updated'} in demo data.`);
    return saved;
  }, [incidents, teams, resources, showToast]);

  const createRecord = useCallback((entity, payload) => mutateRecord('create', entity, null, payload), [mutateRecord]);
  const updateRecord = useCallback((entity, id, payload) => mutateRecord('update', entity, id, payload), [mutateRecord]);
  const deleteRecord = useCallback((entity, id) => mutateRecord('remove', entity, id), [mutateRecord]);

  const resetDemoData = useCallback(() => {
    const fresh = structuredClone(DEMO_INITIAL_DATA);
    setIncidents(fresh.incidents);
    setTeams(fresh.teams);
    setResources(fresh.resources);
    showToast('Demonstration data reset to the fictional sample records.');
  }, [showToast]);

  useEffect(() => {
    try { writeDemoData({ incidents, teams, resources }); }
    catch (error) { showToast(error.message); }
  }, [incidents, teams, resources, showToast]);

  useEffect(() => {
    let cancelled = false;
    let syncing = false;
    const loadSession = async () => {
      if (!isSupabaseConfigured) { setAuthLoading(false); return; }
      const token = await authApiService.getAccessToken();
      if (!token) { if (!cancelled) { setUser(null); setAuthLoading(false); } return; }
      if (syncing) return;
      syncing = true;
      try {
        const account = await authApiService.getCurrentUser();
        if (!cancelled) setUser(account);
      } catch {
        await supabase?.auth.signOut();
        if (!cancelled) setUser(null);
      } finally {
        syncing = false;
        if (!cancelled) setAuthLoading(false);
      }
    };
    loadSession().catch(() => { if (!cancelled) setAuthLoading(false); });
    const { data } = supabase?.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { setUser(null); setAuthLoading(false); }
      if (['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED', 'PASSWORD_RECOVERY'].includes(event)) {
        if (!session?.user) { setUser(null); setAuthLoading(false); return; }
        const metadata = session.user.user_metadata || {};
        setUser({ ...metadata, id: session.user.id, email: session.user.email, name: metadata.name || session.user.email, role: metadata.role || 'user' });
        setAuthLoading(false);
      }
    }) || { data: null };
    return () => { cancelled = true; data?.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!toast.show) return;
    const timer = setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync theme with document element
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.setAttribute('data-theme', theme);
    }
  }, [theme]);

  useEffect(() => {
    try { localStorage.setItem('resquard_theme', theme); } catch { /* Ignore preference storage failures. */ }
  }, [theme]);

  // Derived user avatar initials
  const userName = user?.name;
  const avatarInitials = useMemo(() => {
    if (!userName) return 'U';
    return userName
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [userName]);

  // Compute non-resolved critical incidents count
  const criticalCount = useMemo(() => {
    return incidents.filter((i) => {
      const isCritical = String(i.severity).toLowerCase() === 'critical';
      const isResolved = String(i.status).toLowerCase() === 'resolved';
      return isCritical && !isResolved;
    }).length;
  }, [incidents]);

  // Drawer handlers
  const openDrawer = useCallback((type, id) => {
    setDrawer({ isOpen: true, type, id });
  }, []);

  const closeDrawer = useCallback(() => {
    setDrawer({ isOpen: false, type: null, id: null });
  }, []);

  // Modal handlers
  const openReportModal = useCallback((coords = null) => {
    if (coords) setSelectedMapPoint(coords);
    setIsReportModalOpen(true);
  }, []);

  const closeReportModal = useCallback(() => {
    setIsReportModalOpen(false);
    setSelectedMapPoint(null);
  }, []);

  // Profile update
  // Incident actions - Assign team to incident (Section N, O)
  const assignTeam = useCallback(async (incidentId, teamName = null, teamId = null) => {
    const assignedId = teamId || null;
    const assignedTeam = teams.find((team) => (assignedId && (team.teamId === assignedId || team.id === assignedId)) || (teamName && team.name === teamName));
    if (!incidents.some((incident) => incident.id === incidentId) || !assignedTeam) {
      showToast('Assignment failed: select an existing incident and response team.');
      return false;
    }
    setIncidents((previous) => previous.map((incident) => incident.id === incidentId
      ? { ...incident, team: assignedTeam.name, assignedTeamId: assignedId, status: 'Assigned', simulated: true }
      : incident));
    setTeams((previous) => previous.map((team) => (team.teamId === assignedId || team.id === assignedId)
      ? { ...team, status: 'assigned', availability: 'assigned', currentIncidentId: incidentId, simulated: true }
      : team));
    showToast(`Demo assignment saved locally: ${assignedTeam.name} → ${incidentId}.`);
    return true;
  }, [teams, incidents, showToast]);

  // Incident actions - Advance status workflow (Section O)
  // REPORT -> VERIFY -> ASSIGN RESPONSE TEAM -> RESCUE DISPATCHED -> IN PROGRESS -> RESOLVED
  const updateIncidentStatus = useCallback(async (incidentId, forcedStatus = null) => {
    const incident = incidents.find((item) => item.id === incidentId);
    if (!incident) return false;
    const currentNorm = LEGACY_STATUS_MAP[incident.status] || incident.status;
    const currentIdx = WORKFLOW_ORDER.indexOf(currentNorm);
    const nextStatus = forcedStatus || (currentIdx >= 0 && currentIdx < WORKFLOW_ORDER.length - 1 ? WORKFLOW_ORDER[currentIdx + 1] : currentNorm);
    setIncidents((previous) => previous.map((item) => item.id === incidentId ? { ...item, status: nextStatus, updatedAt: new Date().toISOString(), simulated: true } : item));
    showToast(`Demo incident status saved locally as ${nextStatus}.`);
    return true;
  }, [incidents, showToast]);

  // Report new incident (Section L: immediate marker, no page reload)
  const reportIncident = useCallback(async (incidentData) => {
    const created = {
      ...incidentData,
      id: `DEMO-INC-${Date.now()}`,
      address: incidentData.location,
      affected: Number(incidentData.affectedPeople || 0),
      severity: String(incidentData.severity || 'medium').toLowerCase(),
      status: 'Reported',
      reportedAt: new Date().toISOString(),
      simulated: true,
      desc: incidentData.description,
    };
    setIncidents((prev) => [created, ...prev]);
    closeReportModal();
    showToast('Simulated incident saved to this browser only. No emergency service was contacted.');
    return created;
  }, [closeReportModal, showToast]);

  // Resource actions
  const allocateResource = useCallback(async (resourceId, quantity, destination, priority) => {
    const resource = resources.find((item) => item.id === resourceId);
    if (!resource || resource.amount == null || !Number.isFinite(Number(quantity)) || quantity <= 0 || quantity > resource.amount || !String(destination || '').trim()) return false;
    const updated = {
      ...resource,
      amount: resource.amount - Number(quantity),
      status: resource.amount - Number(quantity) <= 0 ? 'depleted' : resource.amount - Number(quantity) < 50 ? 'low' : 'available',
      allocations: [...(resource.allocations || []), { amount: Number(quantity), destination: String(destination).trim(), priority, allocatedAt: new Date().toISOString(), simulated: true }],
      simulated: true,
    };
    setResources((previous) => previous.map((item) => item.id === resourceId ? updated : item));
    closeDrawer();
    showToast('Demo resource allocation saved locally. No supplies were dispatched.');
    return true;
  }, [resources, closeDrawer, showToast]);

  // Hospital capacity aggregations
  const hospitalStats = useMemo(() => {
    return {
      total: hospitals.length,
      mapped: hospitals.filter((hospital) => Number.isFinite(hospital.latitude) && Number.isFinite(hospital.longitude)).length,
      availabilityUpdates: 0,
      liveAvailabilityConnected: false,
    };
  }, [hospitals]);

  // Map controls
  const toggleMapLayer = useCallback((layerName) => {
    setMapLayers((prev) => ({
      ...prev,
      [layerName]: !prev[layerName],
    }));
  }, []);

  const zoomIn = useCallback(() => {
    setMapZoom((prev) => Math.min(1.6, Math.round((prev + 0.1) * 10) / 10));
  }, []);

  const zoomOut = useCallback(() => {
    setMapZoom((prev) => Math.max(0.7, Math.round((prev - 0.1) * 10) / 10));
  }, []);

  const value = {
    // User profile
    user,
    avatarInitials,
    signIn,
    signOut,
    authLoading,
    authApiConfigured: authApiService.isConfigured,
    isInitialLoading,

    // Theme & Settings
    theme,
    setTheme,
    toggleAppearance: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    resetDemoData,

    // Data Collections
    incidents,
    dashboardSummary,
    refreshEntity,
    createRecord,
    updateRecord,
    deleteRecord,
    criticalCount,
    teams,
    zones,
    resources,
    hospitals,
    ambulances,
    dataSources,
    hospitalStats,

    // Real-Time
    userLocation,
    setUserLocation,
    lastUpdated,
    isPolling,

    // Actions
    assignTeam,
    updateIncidentStatus,
    reportIncident,
    allocateResource,

    // Drawer & Modal
    drawer,
    openDrawer,
    closeDrawer,
    isReportModalOpen,
    openReportModal,
    closeReportModal,
    selectedMapPoint,
    setSelectedMapPoint,
    isPickingLocation,
    setIsPickingLocation,

    // Toast
    toast,
    showToast,

    // Map
    mapLayers,
    setMapLayers,
    toggleMapLayer,
    mapZoom,
    zoomIn,
    zoomOut,
    mapSearch,
    setMapSearch,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
