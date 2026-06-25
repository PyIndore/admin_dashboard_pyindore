// Connectivity diagnostic: node --env-file=.env.local scripts/db-check.mjs
import postgres from "postgres";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const url = new URL(raw);
const password = decodeURIComponent(url.password);
console.log("user:", url.username, "| host:", url.hostname, "| decoded pw length:", password.length);

async function tryConnect(label, sql) {
  try {
    const rows = await sql`select current_user as usr`;
    console.log(`[${label}] CONNECTED as ${rows[0].usr}`);
    return true;
  } catch (err) {
    console.log(`[${label}] FAILED: ${err.message}`);
    return false;
  } finally {
    await sql.end();
  }
}

// A: explicit, decoded password
const a = await tryConnect(
  "explicit-decoded",
  postgres({
    host: url.hostname,
    port: Number(url.port),
    username: url.username,
    password,
    database: url.pathname.slice(1) || "postgres",
    ssl: "require",
    prepare: false,
    max: 1,
  }),
);

// B: raw URL string (how the app uses it)
const b = await tryConnect("raw-url", postgres(raw, { ssl: "require", prepare: false, max: 1 }));

process.exitCode = a || b ? 0 : 1;
