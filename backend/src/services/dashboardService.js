import { query } from '../config/database.js';

class DashboardService {
  async getDashboardSummary() {
    const [incidents, resources, hospitals, teams] = await Promise.all([
      query(`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE lower(status) <> 'resolved')::int AS active,
        count(*) FILTER (WHERE lower(status) <> 'resolved' AND lower(severity) = 'critical')::int AS critical,
        COALESCE(sum(affected_people), 0)::int AS people_affected
        FROM incidents`),
      query(`SELECT count(*) FILTER (WHERE lower(status) = 'available')::int AS available FROM resources`),
      query(`SELECT count(*)::int AS total,
        count(*) FILTER (WHERE latitude IS NOT NULL AND longitude IS NOT NULL)::int AS mapped
        FROM hospitals`),
      query(`SELECT count(*) FILTER (WHERE lower(availability) IN ('deployed', 'assigned', 'available'))::int AS active FROM teams`),
    ]);
    const incidentStats = incidents.rows[0];
    return {
      activeIncidents: incidentStats.active,
      criticalIncidents: incidentStats.critical,
      availableResources: resources.rows[0].available,
      hospitalDirectoryCount: hospitals.rows[0].total,
      mappedHospitalCount: hospitals.rows[0].mapped,
      liveAvailabilityConnected: false,
      availableHospitalBeds: null,
      activeTeams: teams.rows[0].active,
      totalIncidents: incidentStats.total,
      totalHospitalBeds: null,
      totalICUBedsAvailable: null,
      totalAmbulances: null,
      peopleAffected: incidentStats.people_affected,
    };
  }
}

export const dashboardService = new DashboardService();
export default dashboardService;
