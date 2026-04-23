#!/usr/bin/env node
// Dump Turso schema + a couple sample rows per table for integration planning.
// Run from the dashboard/ directory:
//   node scripts/turso-schema.mjs
// Writes the full report to ./scripts/turso-schema.out (and prints a short
// summary to stdout) so terminals that truncate long output don't lose data.
// Reads TURSO_DATABASE_URL + TURSO_AUTH_TOKEN from ./.env.

import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@libsql/client';

// Tiny .env loader — avoids adding dotenv just for a one-off script
try {
  const envText = readFileSync(new URL('../.env', import.meta.url), 'utf8');
  for (const line of envText.split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (!m) continue;
    if (!process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* no .env — fall through to env already set */ }

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error('Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in env.');
  process.exit(1);
}

const db = createClient({ url, authToken });

const tables = await db.execute(
  "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'libsql_%' ORDER BY name",
);

const lines = [];
const log = (...parts) => lines.push(parts.join(' '));

if (!tables.rows.length) {
  log('(no user tables found)');
} else {
  for (const row of tables.rows) {
    const name = row.name;
    log('=== TABLE:', name, '===');
    log(row.sql);
    try {
      const count = await db.execute(`SELECT COUNT(*) AS c FROM "${name}"`);
      log(`rows: ${count.rows[0].c}`);
      const sample = await db.execute(`SELECT * FROM "${name}" LIMIT 2`);
      if (sample.rows.length) {
        log('sample:');
        for (const r of sample.rows) log(' ', JSON.stringify(r));
      }
    } catch (e) {
      log('  (could not read rows:', e.message, ')');
    }
    log('');
  }
}

const outputPath = new URL('./turso-schema.out', import.meta.url);
writeFileSync(outputPath, lines.join('\n') + '\n', 'utf8');

console.log(`Wrote ${lines.length} lines to ${outputPath.pathname}`);
console.log(`Tables found: ${tables.rows.length}`);
for (const t of tables.rows) console.log(`  - ${t.name}`);
console.log('\nOpen the full file with:');
console.log(`  code ${outputPath.pathname}       # VS Code`);
console.log(`  cat "${outputPath.pathname}" | pbcopy   # copy to clipboard`);
