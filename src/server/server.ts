import { createApp } from "./app.ts";
import { config } from "./config.ts";
import { pool, verifyDatabaseConnection } from "./database/connection.ts";

async function start() {
  try {
    await verifyDatabaseConnection();
  } catch (error) {
    console.error("Unable to connect to PostgreSQL. Check DATABASE_URL.");
    console.error(error);
    process.exit(1);
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown();
  });
  process.on("SIGTERM", () => {
    void shutdown();
  });
}

void start();
