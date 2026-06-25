// Row counts + spot check: node --env-file=.env.local scripts/db-counts.mjs
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1 });
const tables = [
  "testimonials", "community_features", "faq", "social_links", "inquiry_types",
  "posts", "members", "sponsors", "sections", "events", "contact_submissions", "site_config",
];
try {
  for (const t of tables) {
    const [{ count }] = await sql`select count(*)::int as count from ${sql(t)}`;
    console.log(`  ${String(count).padStart(3)}  ${t}`);
  }
  const created = await sql`select id, name, status from testimonials where name = 'DB Persist Test'`;
  console.log("created row in Supabase:", created[0] ?? "NOT FOUND");
} finally {
  await sql.end();
}
