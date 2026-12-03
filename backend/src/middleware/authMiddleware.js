import { verifyToken } from '../utils/generateToken.js';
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
    const decoded = verifyToken(token);
    const user = await authService.getCurrentUser(decoded.id || decoded.userId);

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

    if (!user.emailVerified) {
      return errorResponse(res, { statusCode: 403, message: 'Verify your email address before accessing this resource.', errorCode: 'EMAIL_NOT_VERIFIED' });
    }
    if (!user.isApproved) {
      return errorResponse(res, { statusCode: 403, message: 'Your account is awaiting administrator approval.', errorCode: 'ACCOUNT_PENDING_APPROVAL' });
    }
    if ((decoded.tokenVersion || 0) !== (user.tokenVersion || 0)) {
      return errorResponse(res, { statusCode: 401, message: 'This session has been signed out. Please sign in again.', errorCode: 'SESSION_REVOKED' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return errorResponse(res, {
        statusCode: 401,
        message: 'Authentication token has expired. Please sign in again.',
        errorCode: 'TOKEN_EXPIRED',
      });
    }
    if (err.statusCode === 404 || err.errorCode === 'USER_NOT_FOUND') return errorResponse(res, { statusCode: 401, message: 'The user associated with this token no longer exists.', errorCode: 'UNAUTHORIZED_USER_NOT_FOUND' });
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
    const decoded = verifyToken(token);
    const user = await authService.getCurrentUser(decoded.id || decoded.userId);
    if (user && user.isActive && user.emailVerified && user.isApproved && (decoded.tokenVersion || 0) === (user.tokenVersion || 0)) {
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
