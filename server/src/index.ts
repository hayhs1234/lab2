import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { getPool } from "./db/pool.js";

async function start() {
  await getPool().query("SELECT 1");
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`RoomBook API listening on http://localhost:${env.port}`);
  });
}

start().catch((err) => {
  console.error("Failed to start RoomBook API:", err);
  process.exit(1);
});
