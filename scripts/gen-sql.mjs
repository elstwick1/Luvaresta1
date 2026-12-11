// Generate schema.sql & seed.sql dari src/sql.js agar CLI wrangler dan
// auto-bootstrap runtime selalu memakai definisi yang identik.
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { SCHEMA_STATEMENTS, SEED_STATEMENTS, toSqlFile } from "../src/sql.js";

const root = process.cwd();

await writeFile(
  path.join(root, "schema.sql"),
  toSqlFile(
    SCHEMA_STATEMENTS,
    "-- Luvaresta Enterprise Cloudflare D1 Schema v2.1 (idempotent, aman dijalankan berulang)\n-- Auto-generated dari src/sql.js — jangan edit manual."
  )
);

await writeFile(
  path.join(root, "seed.sql"),
  toSqlFile(
    SEED_STATEMENTS,
    "-- Seed data Luvaresta v2.1 (idempotent: INSERT OR IGNORE)\n-- Auto-generated dari src/sql.js — jangan edit manual."
  )
);

console.log("[gen-sql] schema.sql & seed.sql diperbarui dari src/sql.js");
