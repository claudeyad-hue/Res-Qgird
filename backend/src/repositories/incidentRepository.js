import { query, withTransaction } from '../config/database.js';

const map = (r) => r && ({ ...r, id: r.incident_code, incidentCode: r.incident_code, address: r.address, location: r.address, desc: r.description, team: r.assigned_team_name, assignedTeamId: r.assigned_team_id, affectedPeople: r.affected_people, createdAt: r.created_at, updatedAt: r.updated_at, reportedAt: r.created_at });
const byId = (id) => query('SELECT * FROM incidents WHERE incident_code=$1 OR id::text=$1 LIMIT 1', [String(id)]);

class IncidentRepository {
  async findAll({ status, severity, type, search, page = 1, limit = 50 } = {}) {
    const p = Math.max(1, Number(page) || 1), l = Math.min(200, Math.max(1, Number(limit) || 50));
    const values = []; const where = [];
    for (const [column, value] of [['status', status], ['severity', severity], ['type', type]]) if (value) { values.push(String(value).trim().toLowerCase()); where.push(`${column}=$${values.length}`); }
    if (search) { values.push(`%${String(search).trim()}%`); where.push(`(incident_code ILIKE $${values.length} OR title ILIKE $${values.length} OR type ILIKE $${values.length} OR address ILIKE $${values.length})`); }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [count, rows] = await Promise.all([query(`SELECT count(*)::int AS total FROM incidents ${clause}`, values), query(`SELECT * FROM incidents ${clause} ORDER BY created_at DESC LIMIT $${values.length+1} OFFSET $${values.length+2}`, [...values,l,(p-1)*l])]);
    return { data: rows.rows.map(map), total: count.rows[0].total, page: p, limit: l };
  }
  async findById(id) { const r=await byId(id); return map(r.rows[0]); }
  async create(x) {
    const code=x.id||x.incidentCode||`INC-${Date.now()}`;
    return withTransaction(async c=>{
      const r=await c.query(`INSERT INTO incidents(incident_code,title,description,type,severity,status,address,latitude,longitude,location,reported_by,assigned_team_id,assigned_team_name,affected_people,priority)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,ST_SetSRID(ST_MakePoint($8,$9),4326)::geography,$10,(SELECT id FROM teams WHERE team_code=NULLIF($11,'') OR id::text=NULLIF($11,'') LIMIT 1),$12,$13,$14) RETURNING *`,[code,x.title,x.description||x.desc||'',x.type,x.severity||'medium',x.status||'reported',x.address||x.location||'',Number(x.longitude),Number(x.latitude),x.reportedBy||'Public / Field Report',x.assignedTeamId||'',x.team||null,Number(x.affectedPeople)||0,Number(x.priority)||3]);
      await c.query('INSERT INTO incident_updates(incident_id,message,updated_by) VALUES($1,$2,NULLIF($3,\'\')::uuid)',[r.rows[0].id,'Incident reported',x.reportedById||'']); return map(r.rows[0]);
    });
  }
  async update(id,x,user) {
    const existing=await this.findById(id); if(!existing)return null;
    const fields={title:'title',description:'description',type:'type',severity:'severity',status:'status',address:'address',latitude:'latitude',longitude:'longitude',reportedBy:'reported_by',assignedTeamName:'assigned_team_name',affectedPeople:'affected_people',priority:'priority'};
    const sets=[];const values=[];
    for(const [key,col] of Object.entries(fields))if(x[key]!==undefined){values.push(x[key]);sets.push(`${col}=$${values.length}`);}
    if(x.location!==undefined&&x.address===undefined){values.push(x.location);sets.push(`address=$${values.length}`);}
    if(x.assignedTeamId!==undefined){values.push(x.assignedTeamId);sets.push(`assigned_team_id=(SELECT id FROM teams WHERE team_code=NULLIF($${values.length},'') OR id::text=NULLIF($${values.length},'') LIMIT 1)`);}
    if(x.latitude!==undefined||x.longitude!==undefined){const lat=x.latitude??existing.latitude, lng=x.longitude??existing.longitude; values.push(lng,lat);sets.push(`location=ST_SetSRID(ST_MakePoint($${values.length-1},$${values.length}),4326)::geography`);}
    if(!sets.length)return existing;
    values.push(existing.id); const r=await query(`UPDATE incidents SET ${sets.join(',')},updated_at=now() WHERE id=$${values.length} RETURNING *`,values);
    const message=x.status!==undefined?`Status changed to ${x.status}`:'Incident details updated';
    await query('INSERT INTO incident_updates(incident_id,message,updated_by) VALUES($1,$2,NULLIF($3,\'\')::uuid)',[existing.id,message,user?.id||'']);
    return map(r.rows[0]);
  }
  async delete(id) { const r=await byId(id);if(!r.rows[0])return false;return Boolean((await query('DELETE FROM incidents WHERE id=$1',[r.rows[0].id])).rowCount); }
  async nearby({latitude,longitude,radiusMeters=50000,limit=100}={}) { const r=await query(`SELECT *,ST_Distance(location,ST_SetSRID(ST_MakePoint($1,$2),4326)::geography) AS distance_meters FROM incidents WHERE ST_DWithin(location,ST_SetSRID(ST_MakePoint($1,$2),4326)::geography,$3) ORDER BY location <-> ST_SetSRID(ST_MakePoint($1,$2),4326)::geography LIMIT $4`,[longitude,latitude,radiusMeters,limit]);return r.rows.map(row=>({...map(row),distanceMeters:Number(row.distance_meters)})); }
  async history(id) { const r=await byId(id); if(!r.rows[0])return null; const u=await query('SELECT * FROM incident_updates WHERE incident_id=$1 ORDER BY created_at DESC',[r.rows[0].id]);return u.rows; }
}
export const incidentRepository=new IncidentRepository(); export default incidentRepository;
