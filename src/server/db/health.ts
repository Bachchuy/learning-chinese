import postgres from "postgres";
import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local", quiet: true });
async function health() {
  const url = process.env.DATABASE_URL?.trim().replace(/^["']|["']$/g, "");
  if (!url) throw new Error("DATABASE_URL missing");
  const sql = postgres(url, { prepare: false, max: 1, connect_timeout: 8 });
  try {
    await sql`select 1`;
    const tables = await sql`select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename in ('words','users','decks','deck_cards','card_states','review_logs','lesson_progress') order by tablename`;
    const columns = await sql`select table_name, column_name from information_schema.columns where table_schema = 'public' and ((table_name = 'card_states' and column_name = 'learning_steps') or (table_name = 'review_logs' and column_name = 'request_id'))`;
    const grants = await sql`select table_name, grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC') and table_name in ('words','users','decks','deck_cards','card_states','review_logs','lesson_progress')`;
    console.log(JSON.stringify({ connected: true, tables, columns, publicGrants: grants }, null, 2));
    if (tables.length !== 7 || tables.some(t => !t.rowsecurity) || columns.length !== 2 || grants.length !== 0) process.exitCode = 1;
  } finally { await sql.end(); }
}
health().catch(error => {
  // Avoid dumping a connection string, password, or query parameters.
  console.error("Database health check failed:", typeof error?.code === "string" ? error.code : "connection/configuration error");
  process.exitCode = 1;
});
