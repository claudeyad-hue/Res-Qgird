import { query,disconnectDatabase } from '../src/config/database.js';
try{
  const ext=await query("SELECT PostGIS_Full_Version() AS version");
  const migrations=await query('SELECT name,applied_at FROM schema_migrations ORDER BY applied_at');
  const tables=await query("SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema=current_schema() AND table_type='BASE TABLE'");
  console.log(JSON.stringify({connected:true,postgis:ext.rows[0].version,migrations:migrations.rows,tables:tables.rows[0].count},null,2));
}catch(error){console.error(`Database check failed: ${error.message}`);process.exitCode=1;}
finally{await disconnectDatabase();}
