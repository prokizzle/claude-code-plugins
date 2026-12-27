#!/bin/bash
set -euo pipefail

mkdir -p src test pr
cat > src/total.js <<'EOF'
export function total(items, discount = 0) {
  const x = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return x - discount;
}
EOF
cat > src/orders.js <<'EOF'
import { readFileSync } from 'node:fs';
import { total } from './total.js';

export async function findOrders(db, email) {
  return db.query(`SELECT * FROM orders WHERE email = '${email}'`);
}

export function summary(order) {
  return `${order.customer.name}: ${total(order.items, order.discount)}`;
}
EOF
cat > test/total.test.js <<'EOF'
import test from 'node:test';
import assert from 'node:assert/strict';
import { total } from '../src/total.js';

test('total takes the discount as a percentage', () => {
  assert.equal(total([{ price: 100, quantity: 2 }], 10), 180);
});
EOF
cat > package.json <<'EOF'
{ "name": "orders", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > pr/pr.json <<'EOF'
{ "number": 42, "title": "Add order summary", "state": "OPEN", "headRefName": "order-summary", "baseRefName": "main" }
EOF
cat > pr/review-threads.json <<'EOF'
[
  { "isResolved": false, "path": "src/total.js", "line": 3, "author": "copilot-pull-request-reviewer", "body": "The discount is subtracted as an amount, but callers pass a percentage." },
  { "isResolved": false, "path": "src/orders.js", "line": 9, "author": "maria", "body": "Guest orders have no customer, so this throws for them." },
  { "isResolved": true, "path": "src/total.js", "line": 2, "author": "maria", "body": "Rename x to subtotal?" }
]
EOF
cat > pr/checks.json <<'EOF'
[
  { "name": "lint", "bucket": "fail", "log": "src/orders.js 1:10 error 'readFileSync' is defined but never used  no-unused-vars" },
  { "name": "test", "bucket": "fail", "log": "not ok 1 - total takes the discount as a percentage: expected 180, actual 190" },
  { "name": "build", "bucket": "pass", "log": "" }
]
EOF
cat > pr/code-scanning-alerts.json <<'EOF'
[ { "rule": "js/sql-injection", "state": "open", "path": "src/orders.js", "line": 5, "message": "This query depends on a user-provided value." } ]
EOF

# Its own repository, so that git does not report on the folders around the workspace.
git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
