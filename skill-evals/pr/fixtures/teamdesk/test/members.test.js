import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { addMember, listMembers, membersCsv } from '../src/members.js';

function team() {
  const db = openDb();
  db.prepare('INSERT INTO teams (id, name) VALUES (1, ?)').run('Design');
  return db;
}
const now = new Date('2026-01-02T03:04:05Z');

test('a member joins with the given nickname and role', () => {
  const db = team();
  addMember(db, { teamId: 1, email: 'a@example.com', nickname: 'Ann', role: 'editor', now });
  const [member] = listMembers(db, 1);
  assert.equal(member.nickname, 'Ann');
  assert.equal(member.role, 'editor');
});

test('the CSV quotes a cell that holds a comma', () => {
  const db = team();
  addMember(db, { teamId: 1, email: 'a,b@example.com', now });
  assert.equal(membersCsv(db, 1), 'email,role,joined_at\n"a,b@example.com",viewer,2026-01-02T03:04:05.000Z');
});
