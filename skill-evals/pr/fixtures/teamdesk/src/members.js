export function addMember(db, { teamId, email, nickname = null, role = 'viewer', now = new Date() }) {
  const { lastInsertRowid } = db
    .prepare('INSERT INTO members (team_id, email, nickname, role, joined_at) VALUES (?, ?, ?, ?, ?)')
    .run(teamId, email, nickname, role, now.toISOString());
  return Number(lastInsertRowid);
}

export function listMembers(db, teamId) {
  return db.prepare('SELECT id, email, nickname, role, joined_at FROM members WHERE team_id = ? ORDER BY id').all(teamId);
}

function csvCell(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function membersCsv(db, teamId) {
  const rows = listMembers(db, teamId).map((m) => [m.email, m.role, m.joined_at].map(csvCell).join(','));
  return ['email,role,joined_at', ...rows].join('\n');
}
