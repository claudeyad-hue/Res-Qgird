import assert from 'node:assert/strict';
import { DEMO_INITIAL_DATA, mutateDemoCollection, readDemoData, writeDemoData } from '../src/data/demoData.js';

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, String(value)),
};

const seed = readDemoData();
assert.ok(seed.incidents.every((record) => record.simulated), 'seed incidents are marked simulated');
assert.ok(seed.resources.every((record) => record.simulated), 'seed resources are marked simulated');
assert.ok(seed.teams.every((record) => record.simulated), 'seed responders are marked simulated');

let incidents = seed.incidents;
let result = mutateDemoCollection(incidents, 'create', 'incidents', null, { title: 'Test incident' }, '2026-12-13T00:00:00.000Z');
incidents = result.records;
assert.equal(result.saved.title, 'Test incident');
assert.equal(result.saved.simulated, true);
result = mutateDemoCollection(incidents, 'update', 'incidents', result.saved.id, { status: 'Resolved' }, '2026-12-13T00:01:00.000Z');
incidents = result.records;
assert.equal(incidents[0].status, 'Resolved');
result = mutateDemoCollection(incidents, 'remove', 'incidents', incidents[0].id);
incidents = result.records;
assert.equal(result.records.length, seed.incidents.length);
assert.throws(() => mutateDemoCollection([], 'update', 'incidents', 'missing', {}), /Record not found/);

const resource = mutateDemoCollection(seed.resources, 'create', 'resources', null, { name: 'Demo kit', quantity: 4 }).saved;
assert.equal(resource.amount, 4, 'new resource available quantity uses entered quantity');
const team = mutateDemoCollection(seed.teams, 'create', 'teams', null, { name: 'Demo team' }).saved;
assert.equal(team.teamCode, team.id, 'new responders receive a stable demo code');

writeDemoData({ ...seed, incidents });
assert.equal(readDemoData().incidents.length, seed.incidents.length, 'local demo data persists across reloads');
writeDemoData(structuredClone(DEMO_INITIAL_DATA));
assert.equal(readDemoData().incidents.length, DEMO_INITIAL_DATA.incidents.length, 'reset dataset is readable');
console.log('Demo data checks passed: fictional seed, CRUD, validation, and local persistence.');
