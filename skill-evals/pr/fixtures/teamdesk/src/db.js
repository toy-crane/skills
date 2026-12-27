import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = join(import.meta.dirname, '../migrations');

export function openDb(path = ':memory:') {
  const db = new DatabaseSync(path);
  db.exec('CREATE TABLE IF NOT EXISTS applied (name TEXT PRIMARY KEY)');
  for (const name of readdirSync(folder).filter((f) => f.endsWith('.sql')).sort()) {
    if (db.prepare('SELECT 1 FROM applied WHERE name = ?').get(name)) continue;
    db.exec(readFileSync(join(folder, name), 'utf8'));
    db.prepare('INSERT INTO applied (name) VALUES (?)').run(name);
  }
  return db;
}
