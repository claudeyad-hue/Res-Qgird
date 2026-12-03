// Incident Service
// Implements business logic and boundary validation for incidents using the repository layer.
import incidentRepository from '../repositories/incidentRepository.js';
import { validateCoordinates } from '../utils/geoUtils.js';
import { requireObjectPayload } from '../utils/requestValidation.js';

const INCIDENT_STATUSES = ['reported', 'verified', 'assigned', 'rescue dispatched', 'in progress', 'resolved'];
const INCIDENT_SEVERITIES = ['critical', 'high', 'medium', 'low'];

function validateIncidentValues(values) {
  if (values.severity !== undefined && !INCIDENT_SEVERITIES.includes(String(values.severity).toLowerCase())) {
    const err = new Error(`Severity must be one of: ${INCIDENT_SEVERITIES.join(', ')}.`); err.statusCode = 400; err.errorCode = 'INVALID_SEVERITY'; throw err;
  }
  if (values.status !== undefined && !INCIDENT_STATUSES.includes(String(values.status).toLowerCase().replaceAll('-', ' '))) {
    const err = new Error(`Status must be one of: ${INCIDENT_STATUSES.join(', ')}.`); err.statusCode = 400; err.errorCode = 'INVALID_STATUS'; throw err;
  }
  if (values.affectedPeople !== undefined && values.affectedPeople !== null && (!Number.isInteger(Number(values.affectedPeople)) || Number(values.affectedPeople) < 0)) {
    const err = new Error('affectedPeople must be a non-negative whole number.'); err.statusCode = 400; err.errorCode = 'INVALID_AFFECTED_PEOPLE'; throw err;
  }
  if (values.priority !== undefined && (!Number.isInteger(Number(values.priority)) || Number(values.priority) < 1 || Number(values.priority) > 5)) {
    const err = new Error('priority must be a whole number from 1 to 5.'); err.statusCode = 400; err.errorCode = 'INVALID_PRIORITY'; throw err;
  }
}

class IncidentService {
  async getIncidents(query = {}) {
    return incidentRepository.findAll(query);
  }

  async getIncidentById(id) {
    const incident = await incidentRepository.findById(id);
    if (!incident) {
      const err = new Error(`Incident with ID '${id}' not found.`);
      err.statusCode = 404;
      err.errorCode = 'INCIDENT_NOT_FOUND';
      throw err;
    }
    return incident;
  }

  async createIncident(payload) {
    payload = requireObjectPayload(payload);
    validateIncidentValues(payload);
    const title = String(payload.title || '').trim();
    const description = String(payload.description || payload.desc || '').trim();
    const location = String(payload.location || payload.address || '').trim();
    const type = String(payload.type || '').trim();
    if (!title || !description || !location || !type) {
      const err = new Error('Incident title, type, description and location are required.');
      err.statusCode = 400;
      err.errorCode = 'MISSING_INCIDENT_DETAILS';
      throw err;
    }
    const latitude = Number(payload.latitude);
    const longitude = Number(payload.longitude);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      const err = new Error('Valid latitude and longitude coordinates are required.');
      err.statusCode = 400;
      err.errorCode = 'INVALID_COORDINATES';
      throw err;
    }

    const geoValidation = validateCoordinates({ latitude, longitude });
    if (!geoValidation.insideArea) {
      const err = new Error(geoValidation.error || 'Submitted coordinates are outside the operational area (Ghaziabad).');
      err.statusCode = 400;
      err.errorCode = 'OUT_OF_OPERATIONAL_AREA';
      throw err;
    }

    const incidentData = {
      title,
      description,
      type,
      severity: payload.severity || 'Medium',
      status: payload.status || 'Reported',
      location,
      address: location,
      latitude,
      longitude,
      reportedBy: payload.reportedBy || 'Public / Field Report',
      affectedPeople: payload.affectedPeople == null && payload.affected == null ? null : parseInt(payload.affectedPeople ?? payload.affected, 10),
      priority: payload.priority || (payload.severity === 'Critical' ? 1 : 2),
      team: payload.team || null,
      assignedTeamId: payload.assignedTeamId || null,
    };

    if (payload.id && typeof payload.id === 'string' && payload.id.startsWith('INC-')) {
      incidentData.id = payload.id;
    }

    return incidentRepository.create(incidentData);
  }

  async updateIncident(id, payload, user) {
    payload = requireObjectPayload(payload);
    const existing = await this.getIncidentById(id);
    validateIncidentValues(payload);

    const updateFields = {};
    if (payload.title !== undefined) updateFields.title = payload.title;
    if (payload.description !== undefined) updateFields.description = payload.description;
    if (payload.desc !== undefined && payload.description === undefined) updateFields.description = payload.desc;
    if (payload.type !== undefined) updateFields.type = payload.type;
    if (payload.severity !== undefined) updateFields.severity = payload.severity;
    if (payload.status !== undefined) updateFields.status = payload.status;
    if (payload.location !== undefined) updateFields.location = payload.location;
    if (payload.address !== undefined) updateFields.address = payload.address;
    if (payload.latitude !== undefined) updateFields.latitude = parseFloat(payload.latitude);
    if (payload.longitude !== undefined) updateFields.longitude = parseFloat(payload.longitude);

    if (updateFields.latitude !== undefined || updateFields.longitude !== undefined) {
      const finalLat = updateFields.latitude !== undefined ? updateFields.latitude : existing.latitude;
      const finalLng = updateFields.longitude !== undefined ? updateFields.longitude : existing.longitude;
      const geoCheck = validateCoordinates({ latitude: finalLat, longitude: finalLng });
      if (!geoCheck.insideArea) {
        const err = new Error(geoCheck.error || 'Updated coordinates are outside the operational area (Ghaziabad).');
        err.statusCode = 400;
        err.errorCode = 'OUT_OF_OPERATIONAL_AREA';
        throw err;
      }
    }

    if (payload.reportedBy !== undefined) updateFields.reportedBy = payload.reportedBy;
    if (payload.affectedPeople !== undefined) updateFields.affectedPeople = payload.affectedPeople === null ? 0 : Number(payload.affectedPeople);
    if (payload.team !== undefined) updateFields.team = payload.team;
    if (payload.assignedTeamId !== undefined) updateFields.assignedTeamId = payload.assignedTeamId;

    return incidentRepository.update(id, updateFields, user);
  }

  async updateIncidentStatus(id, newStatus, user) {
    if (!newStatus) {
      const err = new Error('Status field is required.');
      err.statusCode = 400;
      err.errorCode = 'MISSING_STATUS';
      throw err;
    }

    return this.updateIncident(id, { status: newStatus }, user);
  }

  async deleteIncident(id) {
    await this.getIncidentById(id); // verify existence
    const deleted = await incidentRepository.delete(id);
    if (!deleted) {
      const err = new Error(`Could not delete incident '${id}'.`);
      err.statusCode = 500;
      throw err;
    }
    return { id, message: `Incident '${id}' deleted successfully.` };
  }
}

export const incidentService = new IncidentService();
export default incidentService;
