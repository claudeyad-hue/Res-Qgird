export function requireObjectPayload(payload, label = 'Request body') {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    const error = new Error(`${label} must be a JSON object.`);
    error.statusCode = 400;
    error.errorCode = 'INVALID_BODY';
    throw error;
  }
  return payload;
}
