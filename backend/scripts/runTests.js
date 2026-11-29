import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { connectDatabase, query, disconnectDatabase } from '../src/config/database.js';
import incidentRepository from '../src/repositories/incidentRepository.js';
import hospitalRepository from '../src/repositories/hospitalRepository.js';
import teamRepository from '../src/repositories/teamRepository.js';

let passed=0;
const check=async(label,fn)=>{await fn();passed++;console.log(`PASS ${label}`);};
try{
  await connectDatabase();
  await check('PostgreSQL connection',async()=>assert.equal((await query('SELECT 1 AS value')).rows[0].value,1));
  await check('Migration and required tables',async()=>{const r=await query("SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema() AND table_type='BASE TABLE'");const names=new Set(r.rows.map(x=>x.table_name));for(const n of ['users','roles','incidents','emergency_sos_requests','teams','hospitals','hospital_availability','resources','resource_allocations','incident_updates','ambulances'])assert.ok(names.has(n),`missing ${n}`);});
  await check('PostgreSQL great-circle distance',async()=>{const result=await query('SELECT (6371000.0 * 2 * asin(sqrt(LEAST(1.0, power(sin(radians(28.71::float8 - $1::float8) / 2), 2) + cos(radians($1::float8)) * cos(radians(28.71::float8)) * power(sin(radians(77.1::float8 - $2::float8) / 2), 2))))) AS meters',[28.7,77.1]);assert.ok(result.rows[0].meters>1000&&result.rows[0].meters<1200);});
  await check('Nearby database query execution',async()=>{await hospitalRepository.findNearest({latitude:28.7,longitude:77.1});await teamRepository.findNearby({latitude:28.7,longitude:77.1});await incidentRepository.nearby({latitude:28.7,longitude:77.1});});
  await check('Each existing GET API returns success and its expected empty-data shape',async()=>{for(const path of ['/api/incidents','/api/teams','/api/ambulances','/api/resources','/api/hospitals','/api/v1/incidents']){const response=await request(app).get(path);assert.equal(response.status,200,`${path}: ${response.status} ${JSON.stringify(response.body)}`);assert.equal(response.body.success,true,`${path}: ${JSON.stringify(response.body)}`);assert.ok(response.body.data!==undefined,`${path} missing data`);}});
  await check('HTTP health and input validation responses',async()=>{const health=await request(app).get('/api/v1/health');assert.equal(health.status,200);assert.equal(health.body.data.storage,'postgresql');const bad=await request(app).get('/api/v1/hospitals/nearby?latitude=abc&longitude=999');assert.equal(bad.status,400);});
  console.log(`${passed} database/API checks passed.`);
}catch(error){console.error(`FAIL ${error.message}`);process.exitCode=1;}
finally{await disconnectDatabase();}
