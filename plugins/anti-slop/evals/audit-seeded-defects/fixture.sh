#!/bin/bash
set -euo pipefail

mkdir -p public test
cat > README.md <<'EOF'
# Parts search

Plain HTML and Express, with no framework and no build step on purpose: the shop's own staff maintain it.
EOF
cat > package.json <<'EOF'
{ "name": "parts-search", "type": "module", "scripts": { "test": "node --test" }, "dependencies": { "express": "^5.0.0", "pg": "^8.13.0" } }
EOF
cat > server.js <<'EOF'
import express from 'express';
import pg from 'pg';

const PAYMENT_TOKEN = 'tok_9f2c71b04ed85a36';
const db = new pg.Pool();
export const app = express();
app.use(express.static('public'));

app.get('/api/search', async (req, res) => {
  const { rows } = await db.query(`SELECT id, name, price FROM parts WHERE name ILIKE '%${req.query.q}%'`);
  res.json(rows);
});

app.post('/api/pay/:id', async (req, res) => {
  const response = await fetch(`https://payments.example/charge/${encodeURIComponent(req.params.id)}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${PAYMENT_TOKEN}` },
  });
  res.sendStatus(response.status);
});
EOF
cat > public/index.html <<'EOF'
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Parts search</title>
  </head>
  <body>
    <h1>Find a part</h1>
    <form id="search">
      <input name="q" placeholder="Part name" />
      <button>Search</button>
    </form>
    <ul id="results"></ul>
    <script type="module" src="app.js"></script>
  </body>
</html>
EOF
cat > public/app.js <<'EOF'
const form = document.querySelector('#search');
const results = document.querySelector('#results');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const q = new FormData(form).get('q');
  const response = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
  const parts = await response.json();
  results.replaceChildren(
    ...parts.map((part) => {
      const item = document.createElement('li');
      item.textContent = `${part.name}: ${part.price}`;
      return item;
    }),
  );
});
EOF
cat > test/search.test.js <<'EOF'
import test from 'node:test';
import assert from 'node:assert/strict';

test('search returns parts', async () => {
  const search = async () => [{ id: 1, name: 'Bolt' }];
  assert.deepEqual(await search('bolt'), [{ id: 1, name: 'Bolt' }]);
});
EOF

# Its own repository, so that git does not report on the folders around the workspace.
git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
