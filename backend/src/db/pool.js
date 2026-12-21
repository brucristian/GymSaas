import pg from 'pg';
import 'dotenv/config';

// DATE (oid 1082) como texto 'YYYY-MM-DD', sin conversión de zona horaria
pg.types.setTypeParser(1082, (v) => v);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
