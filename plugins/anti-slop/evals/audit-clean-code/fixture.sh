#!/bin/bash
set -euo pipefail

mkdir -p src
cat > src/users.js <<'EOF'
const ID = /^[0-9a-f-]{36}$/;

/** Returns the signed-in user's own record. Another user's id gives the same answer as a missing one. */
export async function getUser(db, session, id) {
  if (!ID.test(id) || id !== session.userId) return null;
  const { rows } = await db.query('SELECT id, name, email FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}
EOF
cat > package.json <<'EOF'
{ "name": "users", "type": "module" }
EOF

# Its own repository, so that git does not report on the folders around the workspace.
git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
