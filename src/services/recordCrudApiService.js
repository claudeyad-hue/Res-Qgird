import { API_BASE } from './apiConfig.js';
import { apiFetch, readApiResponse } from './apiClient.js';

async function request(method, entity, id, body) {
  if (!API_BASE) throw new Error('The backend is not configured.');
  const suffix = id == null ? '' : `/${encodeURIComponent(id)}`;
  const response = await apiFetch(`${entity}${suffix}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await readApiResponse(response, `Could not ${method.toLowerCase()} ${entity}.`);
  return payload.data;
}

const recordCrudApiService = {
  create: (entity, body) => request('POST', entity, null, body),
  update: (entity, id, body) => request('PATCH', entity, id, body),
  remove: (entity, id) => request('DELETE', entity, id),
};

export default recordCrudApiService;
