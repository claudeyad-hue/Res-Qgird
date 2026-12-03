import { API_BASE } from './apiConfig.js';
import { apiFetch, readApiResponse } from './apiClient.js';

const dashboardApiService = {
  async getSummary() {
    if (!API_BASE) return null;
    const payload = await readApiResponse(await apiFetch('dashboard/summary'), 'Could not load dashboard statistics.');
    return payload.data || null;
  },
};

export default dashboardApiService;
