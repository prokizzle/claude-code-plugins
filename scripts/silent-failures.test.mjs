/** The proof runner must not pass a case that proves nothing, and the catalog must list every case. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const catalog = fileURLToPath(new URL('../docs/silent-failures/', import.meta.url));

function prove(body, env = {}) {
  const file = join(mkdtempSync(join(tmpdir(), 'case-')), 'sample.sh');
  writeFileSync(file, body);
  const options = { encoding: 'utf-8', env: { ...process.env, ...env } };
  const { status, stdout } = spawnSync('bash', [join(catalog, 'prove.sh'), file], options);
  return { status, stdout };
}

test('a wrong answer without an error is proven', () => {
  const { status, stdout } = prove('bad() { echo 0; }\ngood() { echo 3; }\n');
  assert.equal(status, 0, stdout);
  assert.match(stdout, /^PROVEN +sample/m);
  assert.match(stdout, /^1 proven, 0 not proven, 0 skipped$/m);
});

test('a case that proves nothing fails the run', () => {
  const failing = {
    'same answer': 'bad() { echo 3; }\ngood() { echo 3; }\n',
    'only spaces differ': 'bad() { echo "3"; }\ngood() { echo "   3"; }\n',
    'an error on stderr': 'bad() { echo oops >&2; echo 0; }\ngood() { echo 3; }\n',
    'a failing exit status': 'bad() { echo 0; return 2; }\ngood() { echo 3; }\n',
    'a failing setup': 'setup() { return 1; }\nbad() { echo 0; }\ngood() { echo 3; }\n',
    'a broken correct form': 'bad() { echo 0; }\ngood() { no-such-program; }\n',
  };
  for (const [name, body] of Object.entries(failing)) {
    const { status, stdout } = prove(body);
    assert.equal(status, 1, `${name}: ${stdout}`);
    assert.match(stdout, /^NOT PROVEN +sample/m, name);
  }
});

test('a skipped case is reported, and fails the run where every tool must be present', () => {
  const missingTool = 'NEEDS=no-such-program\nbad() { echo 0; }\ngood() { echo 3; }\n';
  assert.match(prove(missingTool).stdout, /^SKIPPED +sample: .*no-such-program/m);
  assert.equal(prove(missingTool, { REQUIRE_TOOLS: '1' }).status, 1);
  const otherSystem = 'ONLY_ON=Plan9\nbad() { echo 0; }\ngood() { echo 3; }\n';
  assert.match(prove(otherSystem).stdout, /^SKIPPED +sample: .*Plan9/m);
});

test('a run that proves nothing fails', () => {
  assert.equal(prove('ONLY_ON=Plan9\nbad() { echo 0; }\ngood() { echo 3; }\n').status, 1);
});

test('the catalog links every case once', () => {
  const linked = [...readFileSync(join(catalog, 'README.md'), 'utf-8').matchAll(/\(cases\/([\w-]+\.sh)\)/g)];
  assert.deepEqual(linked.map(([, file]) => file).sort(), readdirSync(join(catalog, 'cases')).sort());
});
