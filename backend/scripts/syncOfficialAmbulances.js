import { GHAZIABAD_AMBULANCES } from '../src/data/ghaziabadAmbulances.js';
import ambulanceRepository from '../src/repositories/ambulanceRepository.js';
import { disconnectDatabase } from '../src/config/database.js';

const apply = process.argv.includes('--apply');
console.log(`${apply ? 'Applying' : 'Dry run'}: ${GHAZIABAD_AMBULANCES.length} sourced ambulance service records.`);
if (!apply) {
  console.log('Pass --apply after reviewing the source records to upsert these records.');
  process.exit(0);
}
try {
  await ambulanceRepository.upsertSourceRecords(GHAZIABAD_AMBULANCES);
  console.log('Sourced ambulance records upserted.');
} catch (error) {
  console.error(`Ambulance sync failed: ${error.message}`);
  process.exitCode = 1;
} finally { await disconnectDatabase(); }
