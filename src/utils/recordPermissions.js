const WRITE_ROLES = {
  incidents: ['admin', 'operator', 'responder', 'government_authority', 'police', 'fire_department', 'rescue_team'],
  hospitals: ['admin', 'medical', 'government_authority'],
  resources: ['admin', 'operator', 'medical', 'government_authority'],
  teams: ['admin', 'operator', 'responder', 'government_authority', 'rescue_team'],
  ambulances: ['admin', 'medical', 'government_authority'],
};

const DELETE_ROLES = {
  incidents: ['admin', 'operator'],
  hospitals: ['admin'],
  resources: ['admin', 'operator'],
  teams: ['admin', 'operator'],
  ambulances: ['admin'],
};

export function canManageRecords(entity, user) {
  return WRITE_ROLES[entity]?.includes(String(user?.role || '').toLowerCase()) || false;
}

export function canDeleteRecords(entity, user) {
  return DELETE_ROLES[entity]?.includes(String(user?.role || '').toLowerCase()) || false;
}
