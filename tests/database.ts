import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import * as personas from "./personas";

// The parts of Supabase that the migrations build on, with its permissive default grants,
// so the tests prove that the migrations revoke them.
const SUPABASE_STUBS = `
  create role anon; create role authenticated; create role service_role bypassrls;
  alter default privileges in schema public
    grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public
    grant execute on functions to anon, authenticated, service_role;

  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    email_confirmed_at timestamptz
  );
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;

  create schema storage;
  grant usage on schema storage to anon, authenticated, service_role;
  create table storage.buckets (
    id text primary key, name text, public boolean,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets, name text, metadata jsonb, unique (bucket_id, name)
  );
  alter table storage.objects enable row level security;
  grant all on storage.objects to anon, authenticated, service_role;
`;

/** Every migration, applied to a real Postgres running in memory. */
export async function createDatabase() {
  const db = new PGlite();
  await db.exec(SUPABASE_STUBS);
  const migrations = join(process.cwd(), "supabase/migrations");
  for (const file of readdirSync(migrations).sort()) {
    await db.exec(readFileSync(join(migrations, file), "utf8"));
  }
  return db;
}

/** Fills the directory with invented people, all listed publicly. */
export async function loadPersonas(db: PGlite) {
  const tables: [string, Record<string, unknown>[]][] = [
    ["person", personas.people],
    ["student_profile", personas.studentProfiles],
    ["person_social_link", personas.socialLinks],
    ["person_relationship", personas.relationships],
    ["person_media", personas.media],
  ];
  await db.exec("set role service_role");
  for (const [table, rows] of tables) {
    const columns = Object.keys(rows[0] ?? {}).join(", ");
    await db.query(
      `insert into ${table} (${columns})
       select ${columns} from json_populate_recordset(null::${table}, $1)`,
      [JSON.stringify(rows)],
    );
  }
  await db.exec("reset role");
}

/** Acts as a signed-in user, or as a visitor when `userId` is null. */
export async function actAs(db: PGlite, userId: string | null) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
  await db.exec(`set role ${userId ? "authenticated" : "anon"}`);
}

export async function createUser(db: PGlite, email: string, confirmed = true) {
  await db.exec("reset role");
  const { rows } = await db.query<{ id: string }>(
    "insert into auth.users (email, email_confirmed_at) values ($1, $2) returning id",
    [email, confirmed ? new Date().toISOString() : null],
  );
  return rows[0]!.id;
}
