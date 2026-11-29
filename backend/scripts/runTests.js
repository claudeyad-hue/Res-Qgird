import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDatabase,query,withTransaction,disconnectDatabase } from '../src/config/database.js';
import incidentRepository from '../src/repositories/incidentRepository.js';
import hospitalRepository from '../src/repositories/hospitalRepository.js';
import teamRepository from '../src/repositories/teamRepository.js';

let passed=0;
const check=(label,fn)=>async()=>{await fn();passed++;console.log(`PASS ${label}`);};
try{
  await connectDatabase();
  await (await check('PostgreSQL connection',async()=>assert.equal((await query('SELECT 1 AS value')).rows[0].value,1)))();
  await (await check('PostGIS extension',async()=>assert.ok((await query('SELECT PostGIS_Full_Version() version')).rows[0].version)))();
  await (await check('Migration and required tables',async()=>{const r=await query("SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema()");const names=new Set(r.rows.map(x=>x.table_name));for(const n of ['users','roles','incidents','emergency_sos_requests','teams','hospitals','hospital_availability','resources','resource_allocations','incident_updates'])assert.ok(names.has(n),`missing ${n}`);}))();
  await (await check('CRUD and geography distance (rolled back)',async()=>withTransaction(async c=>{await c.query('CREATE TEMP TABLE resqgrid_test(id integer primary key,value text,location geography(Point,4326)) ON COMMIT DROP');await c.query("INSERT INTO resqgrid_test VALUES(1,'before',ST_SetSRID(ST_MakePoint(77.1,28.7),4326)::geography)");await c.query("UPDATE resqgrid_test SET value='after' WHERE id=1");const got=await c.query("SELECT value,ST_Distance(location,ST_SetSRID(ST_MakePoint(77.1,28.71),4326)::geography) meters,ST_DWithin(location,ST_SetSRID(ST_MakePoint(77.1,28.71),4326)::geography,2000) nearby FROM resqgrid_test WHERE id=1");assert.equal(got.rows[0].value,'after');assert.ok(Number(got.rows[0].meters)>0);assert.equal(got.rows[0].nearby,true);await c.query('DELETE FROM resqgrid_test WHERE id=1');assert.equal((await c.query('SELECT count(*)::int count FROM resqgrid_test')).rows[0].count,0);throw Object.assign(new Error('rollback test complete'),{testRollback:true});}).catch(e=>{if(e.testRollback)return;throw e;})))();
  await (await check('PostGIS hospital, rescue team and incident search queries',async()=>{await hospitalRepository.findNearest({latitude:28.7,longitude:77.1});await teamRepository.findNearby({latitude:28.7,longitude:77.1});await incidentRepository.nearby({latitude:28.7,longitude:77.1});}))();
  await (await check('HTTP health and input validation responses',async()=>{const health=await request(app).get('/api/v1/health');assert.equal(health.status,200);assert.equal(health.body.data.storage,'postgresql');const bad=await request(app).get('/api/v1/hospitals/nearby?latitude=abc&longitude=999');assert.equal(bad.status,400);}))();
  console.log(`${passed} database/API checks passed.`);
}catch(error){console.error(`FAIL ${error.message}`);process.exitCode=1;}
finally{await disconnectDatabase();}
