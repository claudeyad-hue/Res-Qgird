import authService from '../services/authService.js';
import { successResponse } from '../utils/apiResponse.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, role, phone, organization } = req.body || {};
    const result = await authService.registerUser({ name, email, password, role, phone, organization });
    return successResponse(res, { statusCode: 201, message: 'Registration created. Check your email to verify it; administrator approval is required before access.', data: result });
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req, res, next) {
  try { return successResponse(res, { message: 'Email address verified.', data: await authService.verifyEmail(req.body?.token) }); }
  catch (err) { return next(err); }
}

export async function resendVerification(req, res, next) {
  try { return successResponse(res, { message: 'If this account needs verification, a verification email has been sent.', data: await authService.resendVerification(req.body?.email) }); }
  catch (err) { return next(err); }
}

export async function requestPasswordReset(req, res, next) {
  try { return successResponse(res, { message: 'If an active account exists for this address, a password reset email has been sent.', data: await authService.requestPasswordReset(req.body?.email) }); }
  catch (err) { return next(err); }
}

export async function resetPassword(req, res, next) {
  try { return successResponse(res, { message: 'Password updated successfully.', data: await authService.resetPassword(req.body?.token, req.body?.password) }); }
  catch (err) { return next(err); }
}

export async function listPendingUsers(req, res, next) {
  try { return successResponse(res, { data: await authService.listPendingUsers() }); }
  catch (err) { return next(err); }
}

export async function reviewUser(req, res, next) {
  try { return successResponse(res, { message: 'Account approval updated.', data: await authService.reviewUser(req.params.userId, req.body || {}) }); }
  catch (err) { return next(err); }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};
    const result = await authService.loginUser({ email, password });
    return successResponse(res, {
      statusCode: 200,
      message: 'User logged in successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const profile = { ...req.user };
    delete profile.tokenVersion;
    return successResponse(res, {
      statusCode: 200,
      message: 'Current user profile fetched successfully',
      data: profile,
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try { return successResponse(res, { message: 'Signed out successfully.', data: await authService.logout(req.user.id) }); }
  catch (err) { return next(err); }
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
  register,
  login,
  getMe,
  logout,
  assignHospitalFacilities,
  verifyEmail,
  resendVerification,
  requestPasswordReset,
  resetPassword,
  listPendingUsers,
  reviewUser,
};
