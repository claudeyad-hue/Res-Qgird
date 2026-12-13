import authService from '../services/authService.js';
import { errorResponse } from '../utils/apiResponse.js';

export async function protect(req, res, next) {
  let token = null;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token) {
    return errorResponse(res, {
      statusCode: 401,
      message: 'Access denied. No authentication token provided.',
      errorCode: 'UNAUTHORIZED',
    });
  }

  try {
    const user = await authService.resolveSupabaseUser(token);

    if (!user) {
      return errorResponse(res, {
        statusCode: 401,
        message: 'The user associated with this token no longer exists.',
        errorCode: 'UNAUTHORIZED_USER_NOT_FOUND',
      });
    }

    if (!user.isActive) {
      return errorResponse(res, {
        statusCode: 401,
        message: 'Your account has been deactivated.',
        errorCode: 'ACCOUNT_DEACTIVATED',
      });
    }

    if (!user.isApproved) {
      return errorResponse(res, { statusCode: 403, message: 'Your account is awaiting administrator approval.', errorCode: 'ACCOUNT_PENDING_APPROVAL' });
    }
    req.user = user;
    next();
  } catch (err) {
    if (err.statusCode === 503) return next(err);
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, {
        statusCode: 401,
        message: 'Authentication token has expired. Please sign in again.',
        errorCode: 'TOKEN_EXPIRED',
      });
    }
    if (err.statusCode === 404 || err.errorCode === 'USER_NOT_FOUND') return errorResponse(res, { statusCode: 401, message: 'The user associated with this token no longer exists.', errorCode: 'UNAUTHORIZED_USER_NOT_FOUND' });
    if (err.statusCode && err.statusCode !== 401) return errorResponse(res, { statusCode: err.statusCode, message: err.message, errorCode: err.errorCode || 'AUTHENTICATION_FAILED' });
    if (err.code && !['JsonWebTokenError','TokenExpiredError','NotBeforeError'].includes(err.name)) return next(err);
    return errorResponse(res, { statusCode: 401, message: 'Invalid authentication token.', errorCode: 'INVALID_TOKEN' });
  }
}

export async function optionalProtect(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  try {
    const user = await authService.resolveSupabaseUser(token);
    if (user && user.isActive && user.isApproved) {
      req.user = user;
    }
  } catch {
    // Silently continue for optional auth
  }
  next();
}

export default {
  protect,
  optionalProtect,
};
