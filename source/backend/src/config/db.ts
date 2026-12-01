import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const schema = process.env.DB_SCHEMA;
if (schema && !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(schema)) {
  throw new Error('DB_SCHEMA must be a valid PostgreSQL schema identifier');
}

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT ? parseInt(process.env.DB_PORT, 10) : 5432,
  options: schema ? `-c search_path=${schema}` : undefined,
});

export default pool;
