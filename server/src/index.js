import "dotenv/config";
import { createApp } from "./app.js";
import { openDb } from "./db.js";

const token = process.env.ADMIN_TOKEN || "";
if (token.length < 16 || /change[-_ ]?me/i.test(token)) {
  console.error("\nADMIN_TOKEN is missing or too weak.\n" +
    "1) Run:  npm run token\n2) Put the result in server/.env as  ADMIN_TOKEN=...\n");
  process.exit(1);
}

const db = openDb(process.env.DATABASE_FILE || "./data/code-adda.db");
const app = createApp({
  db,
  adminToken: token,
  corsOrigin: process.env.CORS_ORIGIN || "",
  trustProxy: Number(process.env.TRUST_PROXY || 0),
});

const port = Number(process.env.PORT || 4000);
const server = app.listen(port, () => console.log(`code_ADDA API running on http://localhost:${port}`));

const stop = () => { server.close(() => { db.close(); process.exit(0); }); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
