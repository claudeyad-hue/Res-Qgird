import incidentService from '../services/incidentService.js';
import incidentRepository from '../repositories/incidentRepository.js';
import { successResponse, paginatedResponse } from '../utils/apiResponse.js';

export async function getIncidents(req, res, next) {
  try {
    const result = await incidentService.getIncidents(req.query);
    return paginatedResponse(res, {
      statusCode: 200,
      message: 'Incidents fetched successfully',
      data: result.data,
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (err) {
    next(err);
  }
}

export async function getNearbyIncidents(req,res,next){
  try { const latitude=Number(req.query.latitude),longitude=Number(req.query.longitude),radiusKm=Number(req.query.radiusKm??50);
    if(!Number.isFinite(latitude)||latitude < -90||latitude>90||!Number.isFinite(longitude)||longitude < -180||longitude>180||!Number.isFinite(radiusKm)||radiusKm<=0||radiusKm>100) { const e=new Error('Provide valid latitude, longitude and radiusKm (0 to 100).');e.statusCode=400;e.errorCode='INVALID_NEARBY_QUERY';throw e; }
    const data=await incidentRepository.nearby({latitude,longitude,radiusMeters:radiusKm*1000});
    return successResponse(res,{message:'Nearby incidents fetched.',data});
  } catch(e){next(e);}
}

export async function getIncidentById(req, res, next) {
  try {
    const incident = await incidentService.getIncidentById(req.params.id);
    return successResponse(res, {
      statusCode: 200,
      message: 'Incident fetched successfully',
      data: incident,
    });
  } catch (err) {
    next(err);
  }
}

export async function getIncidentHistory(req,res,next){try{const rows=await incidentRepository.history(req.params.id);if(!rows){const e=new Error('Incident not found.');e.statusCode=404;e.errorCode='INCIDENT_NOT_FOUND';throw e;}return successResponse(res,{message:'Incident history fetched.',data:rows});}catch(e){next(e);}}

export async function createIncident(req, res, next) {
  try {
    const incident = await incidentService.createIncident(req.body);
    return successResponse(res, {
      statusCode: 201,
      message: 'Incident reported successfully',
      data: incident,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIncident(req, res, next) {
  try {
    const incident = await incidentService.updateIncident(req.params.id, req.body, req.user);
    return successResponse(res, {
      statusCode: 200,
      message: 'Incident updated successfully',
      data: incident,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIncidentStatus(req, res, next) {
  try {
    const status = req.body?.status;
    const incident = await incidentService.updateIncidentStatus(req.params.id, status, req.user);
    return successResponse(res, {
      statusCode: 200,
      message: `Incident status updated to '${incident.status}'`,
      data: incident,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteIncident(req, res, next) {
  try {
    const result = await incidentService.deleteIncident(req.params.id);
    return successResponse(res, {
      statusCode: 200,
      message: result.message,
      data: { id: result.id },
    });
  } catch (err) {
    next(err);
  }
}

export default {
  getIncidents,
  getIncidentById,
  createIncident,
  updateIncident,
  updateIncidentStatus,
  deleteIncident,
};
