import pg from "pg";
import { config } from "../config.ts";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
});

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL client error");
  console.error(error);
});

export async function verifyDatabaseConnection(): Promise<void> {
  await pool.query("SELECT 1");
}
