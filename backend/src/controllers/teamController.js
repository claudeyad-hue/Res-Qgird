import teamService from '../services/teamService.js';
import teamRepository from '../repositories/teamRepository.js';
import { successResponse, paginatedResponse } from '../utils/apiResponse.js';

export async function getTeams(req, res, next) {
  try {
    const result = await teamService.getTeams(req.query);
    return paginatedResponse(res, {
      statusCode: 200,
      message: 'Teams fetched successfully',
      data: result.data,
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (err) {
    next(err);
  }
}
export async function getNearbyTeams(req,res,next){try{const latitude=Number(req.query.latitude),longitude=Number(req.query.longitude),radiusKm=Number(req.query.radiusKm??50);if(!Number.isFinite(latitude)||latitude < -90||latitude>90||!Number.isFinite(longitude)||longitude < -180||longitude>180||!Number.isFinite(radiusKm)||radiusKm<=0||radiusKm>100){const e=new Error('Provide valid latitude, longitude and radiusKm (0 to 100).');e.statusCode=400;e.errorCode='INVALID_NEARBY_QUERY';throw e;}return successResponse(res,{message:'Nearby rescue teams fetched.',data:await teamRepository.findNearby({latitude,longitude,radiusMeters:radiusKm*1000})});}catch(e){next(e);}}

export async function getTeamById(req, res, next) {
  try {
    const team = await teamService.getTeamById(req.params.id);
    return successResponse(res, {
      statusCode: 200,
      message: 'Team fetched successfully',
      data: team,
    });
  } catch (err) {
    next(err);
  }
}

export async function createTeam(req, res, next) {
  try {
    const team = await teamService.createTeam(req.body);
    return successResponse(res, {
      statusCode: 201,
      message: 'Team registered successfully',
      data: team,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTeam(req, res, next) {
  try {
    const team = await teamService.updateTeam(req.params.id, req.body);
    return successResponse(res, {
      statusCode: 200,
      message: 'Team updated successfully',
      data: team,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateTeamStatus(req, res, next) {
  try {
    const status = req.body?.status || req.body?.availability;
    const currentIncidentId = req.body?.currentIncidentId;
    const team = await teamService.updateTeamStatus(req.params.id, status, currentIncidentId);
    return successResponse(res, {
      statusCode: 200,
      message: `Team status updated to '${team.availability}'`,
      data: team,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteTeam(req, res, next) {
  try {
    const result = await teamService.deleteTeam(req.params.id);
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
  getTeams,
  getTeamById,
  createTeam,
  updateTeam,
  updateTeamStatus,
  deleteTeam,
};
