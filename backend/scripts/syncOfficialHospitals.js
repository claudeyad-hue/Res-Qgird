import { GHAZIABAD_HOSPITALS } from '../src/data/ghaziabadHospitals.js';
import { withTransaction, disconnectDatabase } from '../src/config/database.js';

const apply = process.argv.includes('--apply');
console.log(`${apply ? 'Applying' : 'Dry run'}: ${GHAZIABAD_HOSPITALS.length} sourced hospital records.`);
if (!apply) {
  console.log('Pass --apply after reviewing this source data to upsert these records.');
  process.exit(0);
}

try {
  await withTransaction(async (client) => {
    for (const hospital of GHAZIABAD_HOSPITALS) {
      const sources = hospital.sources || [];
      const result = await client.query(`
        INSERT INTO hospitals(hospital_code,name,category,ownership,address,latitude,longitude,location,contact,
          emergency_service_listed,total_beds,available_beds,total_icu_beds,available_icu_beds,ambulances_count,
          emergency_status,verification_status,source_url)
        VALUES($1,$2,$3,$4,$5,$6,$7,
          CASE WHEN $6::float8 IS NULL OR $7::float8 IS NULL THEN NULL ELSE ST_SetSRID(ST_MakePoint($7,$6),4326)::geography END,
          $8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
        ON CONFLICT(hospital_code) DO UPDATE SET name=EXCLUDED.name,category=EXCLUDED.category,ownership=EXCLUDED.ownership,
          address=EXCLUDED.address,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,location=EXCLUDED.location,
          contact=EXCLUDED.contact,emergency_service_listed=EXCLUDED.emergency_service_listed,
          verification_status=EXCLUDED.verification_status,source_url=EXCLUDED.source_url,updated_at=now()
        RETURNING id`, [hospital.hospitalCode || hospital.id, hospital.name, hospital.category || 'Hospital',
        hospital.ownership || 'not-published', hospital.address, hospital.latitude, hospital.longitude,
        hospital.contact, hospital.emergencyServiceListed, hospital.totalBeds ?? hospital.bedsTotal,
        hospital.availableBeds ?? hospital.bedsAvail, hospital.totalICUBeds ?? hospital.icuTotal,
        hospital.availableICUBeds ?? hospital.icuAvail, hospital.ambulancesCount ?? hospital.ambulances,
        hospital.emergencyStatus || 'unknown', hospital.verificationStatus || 'unverified',
        hospital.sourceUrl || sources[0] || null]);
      const id = result.rows[0].id;
      await client.query('DELETE FROM hospital_specialties WHERE hospital_id=$1', [id]);
      for (const specialty of hospital.specialties || []) await client.query('INSERT INTO hospital_specialties(hospital_id,specialty) VALUES($1,$2)', [id, specialty]);
      await client.query('DELETE FROM hospital_source_urls WHERE hospital_id=$1', [id]);
      for (const url of sources) await client.query('INSERT INTO hospital_source_urls(hospital_id,url) VALUES($1,$2)', [id, url]);
    }
  });
  console.log('Sourced hospital rows upserted.');
} catch (error) {
  console.error(`Hospital sync failed: ${error.message}`);
  process.exitCode = 1;
} finally { await disconnectDatabase(); }
