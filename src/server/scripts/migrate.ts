import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config.ts";
import { pool, verifyDatabaseConnection } from "../database/connection.ts";

const migrationsDir = path.join(config.projectRoot, "migrations");

async function migrate() {
  await verifyDatabaseConnection();

  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) UNIQUE NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const entries = await fs.readdir(migrationsDir);
  const files = entries.filter((name) => name.endsWith(".sql")).sort();

  for (const file of files) {
    const applied = await pool.query("SELECT 1 FROM schema_migrations WHERE name = $1", [file]);
    if ((applied.rowCount ?? 0) > 0) {
      console.log(`Skipping ${file} (already applied)`);
      continue;
    }

    const sql = await fs.readFile(path.join(migrationsDir, file), "utf8");
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`Applied ${file}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }
}

try {
  await migrate();
  console.log("Migrations complete");
} catch (error) {
  console.error("Migration failed");
  console.error(error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
