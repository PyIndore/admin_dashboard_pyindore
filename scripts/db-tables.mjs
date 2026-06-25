// List public tables + RLS flag: node --env-file=.env.local scripts/db-tables.mjs
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL, { ssl: "require", prepare: false, max: 1 });
try {
  const rows = await sql`
    select c.relname as "table", c.relrowsecurity as rls
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
    order by c.relname`;
  console.log(`${rows.length} tables:`);
  for (const r of rows) console.log(`  ${r.rls ? "[RLS]" : "[   ]"} ${r.table}`);
} finally {
  await sql.end();
}
