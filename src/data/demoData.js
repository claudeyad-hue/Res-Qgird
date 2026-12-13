// Every record in this file is fictional and exists only for the local demo.
export const DEMO_STORAGE_KEY = 'resqgrid_demo_data_v1';

export const DEMO_INITIAL_DATA = {
  incidents: [
    { id: 'DEMO-INC-101', type: 'Flood', title: 'Simulated street flooding', description: 'Fictional exercise record for dashboard demonstration.', latitude: 28.6692, longitude: 77.4538, address: 'Demo Sector 4, Ghaziabad', location: 'Demo Sector 4, Ghaziabad', severity: 'high', priority: 2, status: 'In Progress', reportedAt: '2026-12-13T08:30:00.000Z', affectedPeople: 18, affected: 18, team: 'Demo Response Alpha', simulated: true },
    { id: 'DEMO-INC-102', type: 'Fire', title: 'Simulated warehouse smoke', description: 'Fictional exercise record. No emergency has been reported.', latitude: 28.6617, longitude: 77.4263, address: 'Demo Industrial Area, Ghaziabad', location: 'Demo Industrial Area, Ghaziabad', severity: 'critical', priority: 1, status: 'Reported', reportedAt: '2026-12-13T09:10:00.000Z', affectedPeople: 0, affected: 0, simulated: true },
    { id: 'DEMO-INC-103', type: 'Road Accident', title: 'Simulated road obstruction', description: 'Fictional training scenario.', latitude: 28.6824, longitude: 77.4415, address: 'Demo Link Road, Ghaziabad', location: 'Demo Link Road, Ghaziabad', severity: 'medium', priority: 3, status: 'Resolved', reportedAt: '2026-12-12T15:00:00.000Z', affectedPeople: 2, affected: 2, simulated: true },
  ],
  teams: [
    { id: 'DEMO-TEAM-1', teamId: 'DEMO-TEAM-1', teamCode: 'DEMO-TEAM-1', name: 'Demo Response Alpha', type: 'Rescue', location: 'Demo Base North', latitude: 28.675, longitude: 77.445, status: 'assigned', availability: 'assigned', simulated: true },
    { id: 'DEMO-TEAM-2', teamId: 'DEMO-TEAM-2', teamCode: 'DEMO-TEAM-2', name: 'Demo Medical Bravo', type: 'Medical', location: 'Demo Base Central', latitude: 28.658, longitude: 77.435, status: 'available', availability: 'available', simulated: true },
  ],
  resources: [
    { id: 'DEMO-RES-1', resourceCode: 'DEMO-RES-1', name: 'Demo drinking water', type: 'Water', location: 'Demo Depot North', latitude: 28.675, longitude: 77.445, amount: 240, quantity: 300, unit: 'cases', status: 'available', simulated: true, allocations: [] },
    { id: 'DEMO-RES-2', resourceCode: 'DEMO-RES-2', name: 'Demo first aid kits', type: 'Medical', location: 'Demo Depot Central', latitude: 28.658, longitude: 77.435, amount: 35, quantity: 50, unit: 'kits', status: 'low', simulated: true, allocations: [] },
  ],
};

export function readDemoData() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY));
    if (saved && Array.isArray(saved.incidents) && Array.isArray(saved.teams) && Array.isArray(saved.resources)) return saved;
  } catch { /* Use seed data if storage is missing or corrupt. */ }
  return structuredClone(DEMO_INITIAL_DATA);
}

export function writeDemoData(data) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(data));
  } catch {
    throw new Error('Browser storage is unavailable. Your demo change could not be saved.');
  }
}

export function mutateDemoCollection(records, operation, entity, id, payload = {}, now = new Date().toISOString()) {
  if (!Array.isArray(records)) throw new Error('Demo records must be a list.');
  if (operation === 'create') {
    const code = `DEMO-${entity.slice(0, -1).toUpperCase()}-${Date.now()}`;
    const created = { ...payload, id: code, simulated: true, createdAt: now };
    if (entity === 'teams') Object.assign(created, { teamId: code, teamCode: code });
    if (entity === 'resources') Object.assign(created, { resourceCode: code, amount: Number(payload.amount ?? payload.quantity ?? 0) });
    return { records: [created, ...records], saved: created };
  }
  const existing = records.find((record) => record.id === id || record.teamId === id);
  if (!existing) throw new Error('Record not found. Refresh and try again.');
  if (operation === 'update') {
    const saved = { ...existing, ...payload, updatedAt: now, simulated: true };
    return { records: records.map((record) => record === existing ? saved : record), saved };
  }
  if (operation === 'remove') return { records: records.filter((record) => record !== existing), saved: existing };
  throw new Error(`Unknown demo operation: ${operation}`);
}
