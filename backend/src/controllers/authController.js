import authService from '../services/authService.js';
import { successResponse } from '../utils/apiResponse.js';

export async function listPendingUsers(req, res, next) {
  try { return successResponse(res, { data: await authService.listPendingUsers() }); }
  catch (err) { return next(err); }
}

export async function reviewUser(req, res, next) {
  try { return successResponse(res, { message: 'Account approval updated.', data: await authService.reviewUser(req.params.userId, req.body || {}) }); }
  catch (err) { return next(err); }
}

export async function syncSession(req, res) {
  return successResponse(res, { message: 'ResQGrid account loaded.', data: req.user });
}

export async function assignHospitalFacilities(req, res, next) {
  try {
    const { hospitalIds } = req.body;
    if (!Array.isArray(hospitalIds) || hospitalIds.some((id) => typeof id !== 'string')) {
      const error = new Error('hospitalIds must be an array of hospital IDs.');
      error.statusCode = 400;
      error.errorCode = 'INVALID_HOSPITAL_ASSIGNMENT';
      throw error;
    }
    const uniqueIds = [...new Set(hospitalIds.map((id) => id.trim()).filter(Boolean))];
    const account = await authService.assignHospitalFacilities(req.params.userId, uniqueIds);
    return successResponse(res, { statusCode: 200, message: 'Hospital administrator assignment updated.', data: account });
  } catch (error) {
    next(error);
  }
}

export default {
  syncSession,
  assignHospitalFacilities,
  listPendingUsers,
  reviewUser,
};
