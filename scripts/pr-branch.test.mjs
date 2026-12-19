/**
 * shared/pr-branch.sh and the check before a merge: nothing may be pushed except the PR's head branch,
 * nothing in the user's checkout may change. Local bare repositories and a stub gh only.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../shared/pr-branch.sh', import.meta.url));
const BEFORE_MERGE = fileURLToPath(
  new URL('../plugins/agent-workflows/skills/babysit-prs/references/before-merge.md', import.meta.url),
);
const FIX_CONFLICTS = fileURLToPath(
  new URL('../plugins/agent-workflows/skills/pr-fix-all/references/conflicts.md', import.meta.url),
);
const hasJj = spawnSync('jj', ['--version']).status === 0;

/** Answers the few gh calls that are made, from pr.json and the bare repositories. */
const GH_STUB = `#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const { appendFileSync, readFileSync, writeFileSync } = require('node:fs');
const root = process.env.TEST_ROOT, args = process.argv.slice(2), file = root + '/pr.json';
const pr = JSON.parse(readFileSync(file, 'utf-8'));
const after = (flag) => args[args.indexOf(flag) + 1];
const headOid = () => spawnSync('git', ['-C', root + '/' + pr.headRepositoryOwner.login + '/app.git', 'rev-parse', 'refs/heads/' + pr.headRefName], { encoding: 'utf-8' }).stdout.trim();
const print = (data) => {
  if (!args.includes('--jq')) return process.stdout.write(JSON.stringify(data));
  process.stdout.write(spawnSync('jq', ['-r', after('--jq')], { input: JSON.stringify(data), encoding: 'utf-8' }).stdout);
};
appendFileSync(root + '/gh.log', args.join(' ') + '\\n');
const call = args.slice(0, 2).join(' ');
const path = args.find((a) => a.startsWith('repos/')) ?? '';
if ((pr._fail ?? '-') !== '-' && args.join(' ').includes(pr._fail)) process.exit(1);
if (call === 'pr view') print({ headRefOid: headOid(), ...pr });
else if (call === 'repo view') print({ defaultBranchRef: { name: 'main' } });
else if (call === 'pr list') print(args.includes('--base') ? pr._children : pr._parents);
else if (call === 'pr merge') writeFileSync(file, JSON.stringify({ ...pr, autoMergeRequest: null }));
else if (call === 'pr checks') { if (!args.includes('--watch')) print(pr._checks); }
else if (/^repos\\/[^/]+\\/[^/]+$/.test(path)) print({ permissions: { push: pr._push ?? false } });
else if (/\\/branches\\//.test(path)) print({ protected: pr._protected.includes(decodeURIComponent(path.split('/branches/')[1])) });
else if (/\\/permission$/.test(path)) print({ permission: pr._permissions[path.split('/').at(-2)] ?? 'none' });
else if (/\\/reviews/.test(path)) print(pr._reviews);
else if (/\\/pulls\\/\\d+$/.test(path)) print({ user: { login: pr._author }, base: { repo: { full_name: 'acme/app' } }, head: { repo: { full_name: pr.headRepositoryOwner.login + '/app' } } });
else process.exit(1);
`;

/** acme/app is the base repository, fork/app a fork. main has moved on since feature branched off. */
function setup(pr = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'pr-branch-')));
  for (const dir of ['bin', 'trees']) mkdirSync(join(root, dir));
  writeFileSync(join(root, 'bin/gh'), GH_STUB);
  chmodSync(join(root, 'bin/gh'), 0o755);
  const env = {
    ...process.env, TEST_ROOT: root, PATH: join(root, 'bin') + delimiter + process.env.PATH, HOME: root,
    PR_WORKTREES: join(root, 'trees'), GIT_EDITOR: 'true',
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(root, '.gitconfig'), XDG_CONFIG_HOME: root,
    JJ_USER: 'T', JJ_EMAIL: 't@example.com',
  };
  writeFileSync(join(root, '.gitconfig'), '[user]\nname=T\nemail=t@example.com\n[init]\ndefaultBranch=main\n[advice]\ndetachedHead=false\n');
  const work = join(root, 'work');
  const exec = (program, args, cwd) => spawnSync(program, args, { cwd, env, encoding: 'utf-8' });
  const run = (program, cwd) => (...args) => {
    const r = exec(program, args, cwd);
    assert.equal(r.status, 0, `${program} ${args.join(' ')}: ${r.stderr}`);
    return r.stdout.trim();
  };
  const committer = (cwd) => (name, text = name) => {
    writeFileSync(join(cwd, name), text);
    run('git', cwd)('add', name);
    run('git', cwd)('commit', '-qm', name);
    return run('git', cwd)('rev-parse', 'HEAD');
  };
  const git = run('git', work);
  const commit = committer(work);
  for (const owner of ['acme', 'fork']) exec('git', ['init', '-q', '--bare', join(root, owner, 'app.git')], root);
  mkdirSync(work);
  git('init', '-q');
  git('remote', 'add', 'origin', join(root, 'acme/app.git'));
  commit('a');
  git('checkout', '-qb', 'feature');
  commit('b');
  git('push', '-q', 'origin', 'feature', 'feature:develop');
  git('push', '-q', join(root, 'fork/app.git'), 'feature:main', 'feature:feature');
  git('checkout', '-q', 'main');
  commit('c');
  git('push', '-qu', 'origin', 'main', 'main:release');
  const update = (changes) => {
    const file = join(root, 'pr.json');
    const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf-8')) : {};
    writeFileSync(file, JSON.stringify({ ...old, ...changes }));
  };
  update({
    state: 'OPEN', isDraft: false, mergeable: 'MERGEABLE', statusCheckRollup: [], headRefName: 'feature', baseRefName: 'main',
    isCrossRepository: false, autoMergeRequest: null, headRepository: { name: 'app' }, headRepositoryOwner: { login: 'acme' },
    url: join(root, 'acme/app/pull/7'), _children: [], _parents: [], _protected: [], _permissions: { alice: 'write' },
    _reviews: [], _author: 'alice', ...pr,
  });
  const refs = () => Object.fromEntries(['acme', 'fork'].flatMap((owner) =>
    run('git', join(root, owner, 'app.git'))('for-each-ref', '--format=%(refname:short) %(objectname)').split('\n')
      .map((line) => line.split(' ')).map(([name, sha]) => [`${owner}/${name}`, sha])));
  /** Everything of the user's that must never change: HEAD, every ref, index, edits, untracked files, stashes. */
  const mine = (cwd = work) => [
    ['rev-parse', 'HEAD'], ['rev-parse', '--abbrev-ref', 'HEAD'], ['for-each-ref'], ['diff'], ['diff', '--cached'], ['status', '--porcelain'], ['stash', 'list'],
  ].map((args) => exec('git', args, cwd).stdout);
  const script = (...args) => exec('bash', [SCRIPT, ...args], work);
  const ok = (...args) => { const r = script(...args); assert.equal(r.status, 0, `${args.join(' ')}: ${r.stderr}`); return r.stdout; };
  const stops = (reason, ...args) => {
    const before = [refs(), mine()];
    const r = script(...args);
    assert.equal(r.status, 1, `${args.join(' ')} should stop: ${r.stdout}`);
    assert.match(r.stderr, /^STOP: /m);
    assert.match(r.stderr, reason);
    assert.deepEqual([refs(), mine()], before);
    return r.stderr;
  };
  /** Runs start and returns the worktree it made, with helpers that work inside it. */
  const start = () => {
    const out = ok('start', '7');
    const tree = out.match(/^worktree: (.+)$/m)[1];
    return { out, tree, git: run('git', tree), commit: committer(tree), write: (name, text = name) => writeFileSync(join(tree, name), text) };
  };
  const log = () => (existsSync(join(root, 'gh.log')) ? readFileSync(join(root, 'gh.log'), 'utf-8') : '');
  return { root, env, work, git, commit, update, refs, mine, script, ok, stops, start, log, exec, run, write: (name, text = name) => writeFileSync(join(work, name), text) };
}

const fork = (headRefName) => ({ headRefName, isCrossRepository: true, maintainerCanModify: true, headRepositoryOwner: { login: 'fork' } });
/** Asserts that exactly one remote branch moved, and where to. */
function onlyMoved(before, after, name, sha) {
  assert.deepEqual(after, { ...before, [name]: sha });
  assert.notEqual(before[name], sha);
}

test('rebases and pushes the PR branch only, and changes nothing of the user\'s', () => {
  const t = setup();
  t.git('checkout', '-qb', 'mine');
  t.commit('private');
  t.write('a', 'stashed');
  t.git('stash', '-q');
  t.write('a', 'staged');
  t.git('add', 'a');
  t.write('a', 'edited');
  t.write('b', 'untracked, and a file of the PR');
  const [before, mine] = [t.refs(), t.mine()];
  const pr = t.start();
  assert.ok(pr.tree.startsWith(join(t.root, 'trees')));
  assert.equal(pr.git('rev-parse', 'HEAD'), before['acme/feature']);
  assert.match(pr.out, new RegExp(`^push target: branch feature of .*acme/app$`, 'm'));
  assert.match(pr.out, new RegExp(`^base: main ${before['acme/main']}$`, 'm'));
  assert.match(pr.out, new RegExp(`^head: ${before['acme/feature']}$`, 'm'));
  t.ok('rebase', '7');
  assert.match(t.ok('push', '7'), /^pushed/);
  onlyMoved(before, t.refs(), 'acme/feature', pr.git('rev-parse', 'HEAD'));
  const rebased = t.refs();
  const fix = pr.commit('fix');
  assert.match(t.ok('push', '7'), /update their local branch/);
  onlyMoved(rebased, t.refs(), 'acme/feature', fix);
  assert.match(t.ok('push', '7'), /nothing to push/);
  t.ok('leave', '7');
  assert.ok(!existsSync(pr.tree));
  assert.deepEqual(t.mine(), mine);
  assert.equal(readFileSync(join(t.work, 'b'), 'utf-8'), 'untracked, and a file of the PR');
});

test('works on a user\'s detached HEAD and in the middle of the user\'s own rebase', () => {
  const t = setup();
  t.git('checkout', '-qb', 'mine', 'feature');
  t.commit('c', 'conflicts with main');
  assert.notEqual(t.exec('git', ['rebase', '-q', 'main'], t.work).status, 0);
  t.write('c', 'half resolved');
  const mine = t.mine();
  const pr = t.start();
  t.ok('rebase', '7');
  pr.write('new');
  t.stops(/not pushed/, 'leave', '7');
  t.ok('leave', '7', '--discard');
  assert.deepEqual(t.mine(), mine);
  assert.equal(readFileSync(join(t.work, 'c'), 'utf-8'), 'half resolved');
});

test('runs from inside the worktree too, and commands need a start first', () => {
  const t = setup();
  t.stops(/run start 7 first/, 'rebase', '7');
  t.stops(/run start 7 first/, 'push', '7');
  assert.match(t.ok('leave', '7'), /no worktree/);
  const pr = t.start();
  const fix = pr.commit('fix');
  t.stops(/run start 8 first/, 'push', '8');
  const r = t.exec('bash', [SCRIPT, 'push', '7'], pr.tree);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(t.refs()['acme/feature'], fix);
});

test('a worktree is never shared: a second start stops, and its leave cannot touch the first one\'s edits', () => {
  const t = setup();
  const pr = t.start();
  assert.match(t.stops(/already has a worktree/, 'start', '7'), new RegExp(pr.tree), 'also when it is clean');
  pr.write('new');
  t.stops(/another start found/, 'leave', '7', '--discard');
  assert.match(t.stops(/already has a worktree/, 'start', '7'), /new/);
  const fix = pr.commit('new');
  assert.match(t.stops(/already has a worktree/, 'start', '7'), new RegExp(fix.slice(0, 7)));
  t.stops(/another start found/, 'leave', '7', '--discard');
  assert.equal(pr.git('rev-parse', 'HEAD'), fix);
  t.ok('push', '7');
  t.stops(/already has a worktree/, 'start', '7');
  t.ok('leave', '7');
  assert.ok(!existsSync(pr.tree));
  t.start();
});

test('of several starts at the same time, at most one gets a worktree', async () => {
  const t = setup();
  const codes = await Promise.all(Array.from({ length: 4 }, () => new Promise((done) => {
    spawn('bash', [SCRIPT, 'start', '7'], { cwd: t.work, env: t.env, stdio: 'ignore' }).on('close', done);
  })));
  const started = codes.filter((code) => code === 0).length;
  assert.ok(started <= 1, `${started} started`);
  assert.equal(readdirSync(join(t.root, 'trees')).length, started);
});

test('start cleans up after a deleted folder, but reports commits that were made in it', () => {
  const t = setup();
  const old = t.start();
  rmSync(old.tree, { recursive: true });
  const pr = t.start();
  assert.equal(t.git('worktree', 'list').split('\n').length, 2);
  const fix = pr.commit('fix');
  renameSync(pr.tree, join(t.root, 'moved'));
  assert.match(t.stops(/already has a worktree/, 'start', '7'), new RegExp(fix.slice(0, 7)));
  t.stops(/not pushed/, 'leave', '7');
});

test('git configuration cannot hide new files from leave', () => {
  const t = setup();
  t.git('config', 'status.showUntrackedFiles', 'no');
  const pr = t.start();
  pr.write('new');
  assert.match(t.stops(/not pushed/, 'leave', '7'), /new/);
  assert.match(t.stops(/already has a worktree/, 'start', '7'), /\?\? new/);
  assert.ok(existsSync(join(pr.tree, 'new')));
});

test('PR_WORKTREES may be relative to the current folder, but not inside the repository', () => {
  const t = setup();
  t.env.PR_WORKTREES = '../trees/new';
  assert.ok(t.start().tree.startsWith(join(t.root, 'trees/new/')));
  t.ok('leave', '7');
  for (const inside of ['trees2', '.', '.git/trees', join(t.work, 'x/y')]) {
    t.env.PR_WORKTREES = inside;
    t.stops(/inside the repository/, 'start', '7');
    assert.ok(!existsSync(join(t.work, 'x')) && !existsSync(join(t.work, '.git/trees')));
  }
});

test('one PR\'s files never reach another PR', () => {
  const t = setup();
  const pr = t.start();
  pr.write('only-in-7');
  t.update({ headRefName: 'develop' });
  const other = t.ok('start', '9').match(/^worktree: (.+)$/m)[1];
  assert.notEqual(other, pr.tree);
  assert.ok(!existsSync(join(other, 'only-in-7')));
});

test('lists local commits that are not on the PR, and never publishes them', () => {
  const t = setup();
  assert.match(t.start().out, /^local commits not on the PR: none$/m);
  t.ok('leave', '7');
  t.git('checkout', '-q', 'feature');
  const secret = t.commit('private');
  const before = t.refs();
  const pr = t.start();
  assert.match(pr.out, new RegExp(`local commits not on the PR[^]*${secret.slice(0, 7)} private`));
  t.ok('rebase', '7');
  t.ok('push', '7');
  onlyMoved(before, t.refs(), 'acme/feature', pr.git('rev-parse', 'HEAD'));
  assert.doesNotMatch(pr.git('log', '--format=%s'), /private/);
  t.ok('leave', '7');
  assert.doesNotMatch(t.start().out, /^\w+ b$/m, 'a commit that was only rebased is not new');
});

test('commits of the base are not listed as the user\'s own', () => {
  for (const update of [['rebase', '-q', 'main'], ['merge', '-q', '--no-edit', 'main']]) {
    const t = setup();
    t.git('checkout', '-q', 'feature');
    t.git(...update);
    assert.match(t.start().out, /^local commits not on the PR: none$/m, update[0]);
    t.ok('leave', '7');
    const own = t.commit('private');
    const listed = t.start().out.split('(never pushed unless the user says so)\n')[1];
    assert.equal(listed.trim(), `${own.slice(0, 7)} private`, update[0]);
  }
});

test('lists local commits for a fork PR too, or says that a branch was not checked', () => {
  const t = setup(fork('feature'));
  const listed = () => { const { out } = t.start(); t.ok('leave', '7'); return out.split('local commits not on the PR: ')[1]; };
  t.git('checkout', '-q', 'feature');
  t.commit('private');
  assert.match(listed(), /private/);
  t.git('rebase', '-q', 'main');
  assert.match(listed(), /^\(never[^\n]*\n\w+ private\n$/, 'also after a local rebase');
  t.git('reset', '-q', '--hard', 'main');
  t.commit('unrelated');
  assert.match(listed(), /not checked: your local feature/);
  t.git('remote', 'add', 'mine', join(t.root, 'fork/app.git'));
  t.git('fetch', '-q', 'mine');
  t.git('branch', '-q', '--set-upstream-to', 'mine/feature');
  assert.match(listed(), /unrelated/);
});

test('lists local commits on a branch that gh pr checkout made under another name', () => {
  const t = setup(fork('main'));
  t.git('checkout', '-qb', 'fork/main', 'feature');
  const own = t.commit('mywork');
  // What gh writes when it may push to the fork, and when it may not. Neither has a remote-tracking branch.
  for (const [remote, ref] of [[join(t.root, 'fork/app.git'), 'refs/heads/main'], ['origin', 'refs/pull/7/head']]) {
    t.git('config', 'branch.fork/main.remote', remote);
    t.git('config', 'branch.fork/main.merge', ref);
    const listed = t.start().out.split('(never pushed unless the user says so)\n')[1];
    assert.equal(listed?.trim(), `${own.slice(0, 7)} mywork`, ref);
    t.ok('leave', '7');
  }
});

test('lists a local merge commit only if it has changes of its own', () => {
  const merged = (finish) => {
    const t = setup();
    t.git('checkout', '-q', 'main');
    t.commit('b', 'text of main');
    t.git('push', '-q', 'origin', 'main');
    t.git('checkout', '-q', 'feature');
    finish(t);
    const { out } = t.start();
    return [out.split('local commits not on the PR: ')[1].trim(), t.git('rev-parse', '--short=7', 'HEAD')];
  };
  const marked = (sha) => `(never pushed unless the user says so)\n${sha} merge main (merge commit with its own changes)`;
  const [edited, sha] = merged((t) => {
    t.git('merge', '-q', '--no-commit', 'main~1');
    t.write('a', 'adapted');
    t.git('commit', '-qam', 'merge main');
  });
  assert.equal(edited, marked(sha));
  // A conflict resolved to one side. git show --cc prints nothing for it.
  const [resolved, sha2] = merged((t) => {
    assert.notEqual(t.exec('git', ['merge', '-q', 'main'], t.work).status, 0);
    t.git('checkout', '-q', '--ours', 'b');
    t.git('commit', '-qam', 'merge main');
  });
  assert.equal(resolved, marked(sha2));
  assert.equal(merged((t) => t.git('merge', '-q', '-m', 'merge main', 'main~1'))[0], 'none');
});

test('a fork that cannot be pushed to is not rebased, and auto-merge stays on', () => {
  const closed = { ...fork('feature'), maintainerCanModify: false, autoMergeRequest: { mergeMethod: 'SQUASH' } };
  const t = setup(closed);
  const pr = t.start();
  assert.match(pr.out, /^cannot push to this fork/m);
  assert.match(t.ok('rebase', '7'), /not rebased: cannot push to this fork/);
  assert.match(t.ok('push', '7'), /nothing to push/);
  pr.commit('fix');
  assert.doesNotMatch(t.stops(/cannot push to this fork/, 'push', '7'), /auto-merge/);
  assert.doesNotMatch(t.log(), /pr merge/);
  // The user's own fork, or one of an organization they can write to.
  t.update({ _push: true });
  t.ok('push', '7');
});

test('a PR with merge commits gets its base merged in, so that changes made in a merge are kept', () => {
  const t = setup();
  t.git('checkout', '-q', 'feature');
  t.git('merge', '-q', '--no-commit', 'main');
  t.write('a', 'fixed while merging main');
  t.git('commit', '-qam', 'merge main');
  t.git('push', '-q', 'origin', 'feature');
  t.git('checkout', '-q', 'main');
  t.commit('d');
  t.git('push', '-q', 'origin', 'main');
  const before = t.refs();
  const pr = t.start();
  assert.match(t.ok('rebase', '7'), /^merged, /);
  t.ok('push', '7');
  onlyMoved(before, t.refs(), 'acme/feature', pr.git('rev-parse', 'HEAD'));
  assert.equal(pr.git('show', 'HEAD:a'), 'fixed while merging main');
  pr.git('merge-base', '--is-ancestor', before['acme/feature'], 'HEAD');
  pr.git('merge-base', '--is-ancestor', before['acme/main'], 'HEAD');
  t.ok('leave', '7');
  // The next change on main conflicts.
  t.commit('a', 'other text');
  t.git('push', '-q', 'origin', 'main');
  const again = t.start();
  const r = t.script('rebase', '7');
  assert.equal(r.status, 2);
  assert.match(r.stderr, /git merge --continue/);
  t.stops(/merge is in progress/, 'push', '7');
  t.stops(/unfinished/, 'leave', '7');
  again.write('a', 'both');
  again.git('add', 'a');
  again.git('merge', '--continue');
  t.ok('push', '7');
  t.ok('leave', '7');
  // Everything landed as one squashed commit.
  t.git('checkout', '-q', t.refs()['acme/feature'], '--', '.');
  t.commit('e', 'squashed');
  t.git('push', '-q', 'origin', 'main');
  t.start();
  t.stops(/already on main/, 'rebase', '7');
});

test('a fork PR whose head is main goes to the fork, never to the base repository', () => {
  const t = setup(fork('main'));
  const [before, mine] = [t.refs(), t.mine()];
  const pr = t.start();
  assert.match(pr.out, /^local commits not on the PR: none$/m, 'the user\'s own main is not this PR');
  const fix = pr.commit('fix');
  t.ok('push', '7');
  onlyMoved(before, t.refs(), 'fork/main', fix);
  assert.deepEqual(t.mine(), mine);
});

test('refuses a head that is the base, the default or a protected branch, and a PR that is not open', () => {
  setup({ headRefName: 'main', baseRefName: 'feature' }).stops(/base or default branch/, 'start', '7');
  setup({ baseRefName: 'feature' }).stops(/base or default branch/, 'start', '7');
  setup({ headRefName: 'develop', _protected: ['develop'] }).stops(/protected/, 'start', '7');
  setup({ state: 'MERGED' }).stops(/is MERGED/, 'start', '7');
  for (const call of ['branches/', 'pr list', 'repo view']) setup({ _fail: call }).stops(/cannot read/, 'start', '7');
});

test('develop -> main: a head that other open PRs are based on is only ever fast-forwarded', () => {
  const t = setup({ headRefName: 'develop', _children: [{ number: 12 }] });
  const pr = t.start();
  assert.match(pr.out, /#12/);
  assert.match(t.ok('rebase', '7'), /not rebased: .*#12/);
  assert.match(t.ok('push', '7'), /nothing to push/);
  const before = t.refs();
  const fix = pr.commit('fix');
  t.ok('push', '7');
  onlyMoved(before, t.refs(), 'acme/develop', fix);
  pr.git('commit', '-q', '--amend', '-m', 'rewritten');
  t.stops(/not built on the PR/, 'push', '7');
  // The other PR is opened between the rebase and the push.
  const late = setup();
  late.start();
  late.ok('rebase', '7');
  late.update({ _children: [{ number: 12 }] });
  late.stops(/#12/, 'push', '7');
});

test('stops when every commit of the PR is already on the base', () => {
  const t = setup();
  t.git('cherry-pick', 'feature');
  t.git('push', '-q', 'origin', 'main');
  const pr = t.start();
  t.stops(/already on main/, 'rebase', '7');
  assert.equal(pr.git('rev-parse', 'HEAD'), t.refs()['acme/feature']);
  pr.git('reset', '-q', '--hard', t.refs()['acme/main']);
  t.stops(/already on main/, 'push', '7');
  pr.git('reset', '-q', '--hard', 'HEAD~1');
  t.stops(/already on main/, 'push', '7');
});

test('push stops when the PR was retargeted, renamed, moved or is not what HEAD is built on', () => {
  const changed = (change) => { const t = setup(); t.start().commit('fix'); t.ok('rebase', '7'); change(t); return t; };
  changed((t) => t.update({ baseRefName: 'release' })).stops(/changed/, 'push', '7');
  changed((t) => t.update({ headRefName: 'develop' })).stops(/changed/, 'push', '7');
  changed((t) => t.update({ _protected: ['feature'] })).stops(/protected/, 'push', '7');
  changed((t) => t.git('push', '-qf', 'origin', 'main:feature')).stops(/moved/, 'push', '7');
  const t = setup();
  const pr = t.start();
  pr.write('b', 'edited');
  t.stops(/uncommitted changes/, 'push', '7');
  pr.git('checkout', '-q', '--orphan', 'other');
  pr.git('commit', '-qam', 'other');
  t.stops(/not built on the PR/, 'push', '7');
});

test('a conflicted rebase exits 2, can be finished, and cannot be pushed halfway', () => {
  const t = setup();
  t.commit('b', 'other text');
  t.git('push', '-q', 'origin', 'main');
  const before = t.refs();
  const pr = t.start();
  assert.equal(t.script('rebase', '7').status, 2);
  t.stops(/rebase or merge is in progress/, 'push', '7');
  t.stops(/not pushed/, 'leave', '7');
  pr.write('b', 'both');
  pr.git('add', 'b');
  pr.git('rebase', '--continue');
  t.ok('push', '7');
  onlyMoved(before, t.refs(), 'acme/feature', pr.git('rev-parse', 'HEAD'));
  t.ok('leave', '7');
});

test('turns auto-merge off only for a real push, and a refused push says so', () => {
  const armed = { autoMergeRequest: { mergeMethod: 'SQUASH' } };
  const t = setup(armed);
  const pr = t.start();
  t.ok('push', '7');
  assert.doesNotMatch(t.log(), /pr merge/);
  pr.commit('fix');
  assert.match(t.ok('push', '7'), /auto-merge was on and is now off/);
  t.update(armed);
  pr.commit('fix2');
  const hook = join(t.root, 'acme/app.git/hooks/pre-receive');
  mkdirSync(join(t.root, 'acme/app.git/hooks'), { recursive: true });
  writeFileSync(hook, '#!/bin/sh\nexit 1\n');
  chmodSync(hook, 0o755);
  t.stops(/rejected.*auto-merge was turned off/, 'push', '7');
});

for (const mode of ['--colocate', '--no-colocate']) {
  test(`jj ${mode}: same code, no operation in the user's repository, and jj sees the push after a fetch`, { skip: !hasJj }, () => {
    const t = setup();
    const dir = join(t.root, 'jj');
    t.run('jj', t.root)('git', 'clone', mode, join(t.root, 'acme/app.git'), dir);
    const jj = t.run('jj', dir);
    jj('bookmark', 'track', 'feature', '--remote', 'origin');
    jj('new', 'feature', '-m', 'stacked work');
    writeFileSync(join(dir, 'stacked'), 'user work');
    jj('bookmark', 'create', 'stacked');
    jj('new', 'feature');
    writeFileSync(join(dir, 'private'), 'private');
    jj('commit', '-m', 'private');
    const state = () => [jj('op', 'log', '--no-graph', '-n1', '-T', 'id'), jj('bookmark', 'list', '-a'), jj('log', '-r', 'all()')];
    const script = (...args) => { const r = t.exec('bash', [SCRIPT, ...args], dir); assert.equal(r.status, 0, r.stderr); return r.stdout; };
    const [mine, before] = [state(), t.refs()];
    const out = script('start', '7');
    assert.match(out, /local commits not on the PR[^]*\w+ private$/m);
    assert.doesNotMatch(out, /stacked/);
    script('rebase', '7');
    script('push', '7');
    const tree = out.match(/^worktree: (.+)$/m)[1];
    const pushed = t.run('git', tree)('rev-parse', 'HEAD');
    onlyMoved(before, t.refs(), 'acme/feature', pushed);
    script('leave', '7');
    assert.ok(!existsSync(tree));
    assert.deepEqual(state(), mine);
    jj('git', 'fetch');
    assert.equal(jj('log', '--no-graph', '-r', 'feature@origin', '-T', 'commit_id'), pushed);
    assert.match(jj('log', '-r', 'all()'), /private/);
  });
}

test('jj: lists commits for a fork PR by the remote its bookmark follows', { skip: !hasJj }, () => {
  for (const mode of ['--colocate', '--no-colocate']) {
    const t = setup(fork('feature'));
    const dir = join(t.root, 'jj');
    t.run('jj', t.root)('git', 'clone', mode, join(t.root, 'acme/app.git'), dir);
    const jj = t.run('jj', dir);
    const script = (...args) => { const r = t.exec('bash', [SCRIPT, ...args], dir); assert.equal(r.status, 0, r.stderr); return r.stdout; };
    const listed = () => { const out = script('start', '7'); script('leave', '7'); return out.split('local commits not on the PR: ')[1]; };
    jj('new', 'main', '-m', 'unrelated');
    jj('bookmark', 'create', 'feature');
    assert.match(listed(), /not checked: your local feature/, mode);
    jj('bookmark', 'delete', 'feature');
    jj('git', 'remote', 'add', 'mine', join(t.root, 'fork/app.git'));
    jj('git', 'fetch', '--remote', 'mine');
    jj('new', 'feature@mine', '-m', 'private');
    jj('bookmark', 'create', 'feature');
    assert.match(listed(), /private/, mode);
    jj('bookmark', 'track', 'feature', '--remote', 'mine');
    jj('new', 'main', '-m', 'rewritten');
    jj('bookmark', 'set', 'feature', '--allow-backwards');
    assert.match(listed(), /rewritten/, mode);
    t.update({ headRefName: 'main' });
    assert.match(listed(), /^none$/m, `${mode}: the user's own main is not this PR`);
  }
});

/** Runs the block in before-merge.md as an agent would, and reports whether it reached `gh pr merge`. */
function merge(pr, { base = 'main', sha, shell = 'bash' } = {}) {
  const t = setup(pr);
  const head = t.refs()[`${pr.headRepositoryOwner?.login ?? 'acme'}/feature`];
  t.update({ _reviews: (pr._reviews ?? []).map((r) => ({ commit_id: head, user: { login: r.by, type: 'User' }, ...r })) });
  const block = readFileSync(BEFORE_MERGE, 'utf-8').match(/```bash\n([^]*?)```/)[1]
    .replaceAll('<owner/repo>', 'acme/app').replaceAll('<number>', '7').replaceAll('<base>', base).replaceAll('<sha>', sha ?? head);
  const out = t.exec(shell, ['-c', block], t.work);
  return { merged: /^pr merge 7 --auto .*--match-head-commit/m.test(t.log()), out: out.stdout + out.stderr };
}

test('merges only what the gate saw, into a base that is not another open PR', () => {
  for (const shell of ['bash', 'zsh'].filter((s) => spawnSync(s, ['-c', 'true']).status === 0)) {
    const good = merge({}, { shell });
    assert.ok(good.merged, good.out);
    const refused = (reason, pr, options) => {
      const r = merge(pr, { shell, ...options });
      assert.ok(!r.merged, `${reason} should stop the merge`);
      assert.match(r.out, reason);
    };
    refused(/changed/, { baseRefName: 'release' });
    refused(/changed/, {}, { sha: '0'.repeat(40) });
    refused(/changed/, { isDraft: true });
    refused(/changed/, { statusCheckRollup: [{ __typename: 'CheckRun', status: 'IN_PROGRESS', conclusion: '' }] });
    refused(/changed/, { statusCheckRollup: [{ __typename: 'StatusContext', state: 'FAILURE' }] });
    refused(/waits for #3/, { _parents: [{ number: 3, isCrossRepository: false }] });
    refused(/cannot read/, { _fail: 'pr list' });
    assert.ok(merge({ _parents: [{ number: 3, isCrossRepository: true }] }, { shell }).merged, 'a fork\'s branch of the same name is not the base');
  }
});

test('a fork PR or an author without write access needs an approval from a person with write access', () => {
  const outside = fork('feature');
  for (const shell of ['bash', 'zsh'].filter((s) => spawnSync(s, ['-c', 'true']).status === 0)) {
    const merged = (pr) => merge(pr, { shell }).merged;
    const by = (login, extra) => ({ by: login, state: 'APPROVED', ...extra });
    assert.ok(!merged(outside));
    assert.ok(!merged({ _author: 'stranger' }));
    assert.ok(!merged({ ...outside, _reviews: [by('stranger')] }));
    assert.ok(!merged({ ...outside, _reviews: [by('alice', { user: { login: 'alice', type: 'Bot' } })] }));
    assert.ok(!merged({ ...outside, _reviews: [by('alice', { commit_id: 'older' })] }), 'approved before the last push');
    assert.ok(!merged({ ...outside, _reviews: [by('alice'), by('alice', { state: 'DISMISSED' })] }));
    assert.ok(merged({ ...outside, _reviews: [by('stranger'), by('alice')] }));
    assert.ok(merged({ _author: 'stranger', _reviews: [by('alice')] }));
  }
});

test('after an early push, checks that do not exist yet are never read as passing', () => {
  const block = readFileSync(FIX_CONFLICTS, 'utf-8').match(/```bash\n(export NO_COLOR[^]*?)```/)[1];
  const checks = (pr) => {
    const t = setup(pr);
    writeFileSync(join(t.root, 'bin/sleep'), '#!/bin/sh\n');
    chmodSync(join(t.root, 'bin/sleep'), 0o755);
    return t.exec('bash', ['-c', block.replaceAll('<number>', '7').replaceAll('<sha>', pr.sha ?? t.refs()['acme/feature'])], t.work).stdout.trim();
  };
  const check = (name, state, bucket) => ({ name, state, bucket });
  const good = check('build', 'SUCCESS', 'pass');
  assert.equal(checks({ _checks: [] }), 'checks: not known');
  assert.equal(checks({ statusCheckRollup: [{}], _checks: [good], sha: '0'.repeat(40) }), 'checks: not known', 'checks of an older commit');
  assert.equal(checks({ statusCheckRollup: [{}], _checks: [good] }), 'checks: 1');
  assert.equal(
    checks({ statusCheckRollup: [{}], _checks: [good, check('test', 'IN_PROGRESS', 'pending'), check('lint', 'FAILURE', 'fail')] }),
    'checks: 3\npending: test\nfail: lint',
  );
});
