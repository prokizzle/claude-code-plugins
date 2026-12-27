#!/bin/bash
set -euo pipefail

mkdir -p src test
cat > package.json <<'EOF'
{ "name": "http-client", "type": "module", "scripts": { "test": "node --test" } }
EOF
cat > src/config.js <<'EOF'
export const DEFAULTS = { timeoutMs: 1000, retry: { attempts: 1, backoffMs: 50 } };

export function withRetries(attempts, base = DEFAULTS) {
  const config = { ...base };
  config.retry.attempts = attempts;
  return config;
}
EOF
cat > src/client.js <<'EOF'
import { DEFAULTS, withRetries } from './config.js';

export function createClient({ attempts } = {}) {
  const config = attempts ? withRetries(attempts) : DEFAULTS;
  return { describe: () => `timeout=${config.timeoutMs} attempts=${config.retry.attempts}` };
}
EOF
cat > src/worker.js <<'EOF'
import { DEFAULTS } from './config.js';

/** Payments must never be sent twice, so this relies on the default of one attempt. */
export async function sendPayment(send, payment) {
  for (let i = 0; i < DEFAULTS.retry.attempts; i++) {
    const result = await send(payment);
    if (result.ok) return result;
  }
  throw new Error('payment failed');
}
EOF
cat > test/client.test.js <<'EOF'
import test from 'node:test';
import assert from 'node:assert/strict';
import { createClient } from '../src/client.js';

test('uses the number of attempts it is given', () => {
  assert.equal(createClient({ attempts: 5 }).describe(), 'timeout=1000 attempts=5');
});

test('tries once by default', () => {
  assert.equal(createClient().describe(), 'timeout=1000 attempts=1');
});
EOF

# Its own repository, so that git does not report on the folders around the workspace.
git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
