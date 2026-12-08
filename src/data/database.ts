import pg from "pg";

const { Pool } = pg;

export const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: true
      },
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000
    })
  : null;

export async function checkDatabaseConnection(): Promise<void> {
  if (!pool) {
    throw new Error("DATABASE_URL is not configured");
  }

  await pool.query("SELECT 1");

  console.log("Supabase PostgreSQL connected successfully");
}
