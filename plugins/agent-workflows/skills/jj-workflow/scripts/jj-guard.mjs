#!/usr/bin/env node

/**
 * PreToolUse hook: stops git commands that rewrite local state in a jj-managed repository,
 * where they leave jj's working copy out of step, and names the jj equivalent.
 *
 * Each part of a compound command is checked, so one allowed command cannot carry another
 * through. Commands that only read, or that have no jj equivalent (push, submodule), pass.
 *
 * Reads the tool call as JSON on stdin. Exit 0 allows, exit 2 blocks with a message on stderr.
 * Put JJ_GUARD=off in front of a command to allow it once.
 */

import { existsSync, readFileSync } from 'fs';
import { dirname, resolve } from 'path';

const JJ_EQUIVALENTS = {
  add: 'jj tracks changes automatically, so there is no staging. Use `jj commit -m "..."`, or `jj split` to select changes.',
  commit: 'Use `jj commit -m "type: description"`. It commits every change in the working copy.',
  stash: 'Use `jj new` to start a fresh change; the current work stays as a commit. Use `jj edit <change-id>` to go back.',
  rebase: 'jj rebases descendants automatically. Use `jj rebase -d <destination>` to move a change yourself.',
  merge: 'Use `jj new <change1> <change2>` to create a merge commit.',
  reset: 'Use `jj restore` to restore files, or `jj abandon` to drop a change.',
  'cherry-pick': 'Use `jj duplicate <change-id>` to copy a change.',
};
const NEW_BRANCH = 'Use `jj new` to start a change, then `jj bookmark create <name>` if you need a named branch.';

const GIT_CALL =
  /^\s*(?:\w+=\S*\s+)*(?:(?:command|rtk|sudo|time)\s+)*git((?:\s+(?:-[Cc]\s+\S+|--?[\w-]+(?:=\S+)?))*)\s+([a-z][\w-]*)(.*)$/;

/** Removes heredoc bodies and quoted text, which can mention git without running it. */
function stripText(command) {
  return command
    .replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2(?=\s|$)/g, '')
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, (text) => (/\s/.test(text) ? 'TEXT' : text.slice(1, -1)));
}

function isJjRepo(start) {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, '.jj'))) return true;
    // A .git entry without .jj marks a plain git repository or submodule.
    if (existsSync(resolve(dir, '.git')) || dir === dirname(dir)) return false;
  }
}

function equivalentFor(subcommand, rest) {
  if (['checkout', 'switch'].includes(subcommand)) return /\s(?:-[bBcC]|--create)\b/.test(rest) ? NEW_BRANCH : null;
  return Object.hasOwn(JJ_EQUIVALENTS, subcommand) ? JJ_EQUIVALENTS[subcommand] : null;
}

/** Returns the jj equivalent of the first blocked git call, or null. */
function findBlockedCall(command) {
  let cwd = process.cwd();
  for (const part of stripText(command).split(/&&|\|\||[;|&\n(){}]/)) {
    const cd = part.match(/^\s*cd\s+(\S+)/);
    if (cd) cwd = resolve(cwd, cd[1].replace(/^~(?=\/|$)/, process.env.HOME ?? '~'));

    const call = part.match(GIT_CALL);
    if (!call) continue;
    const equivalent = equivalentFor(call[2], call[3]);
    const target = call[1].match(/-C\s+(\S+)/)?.[1];
    if (equivalent && isJjRepo(target ? resolve(cwd, target) : cwd)) return equivalent;
  }
  return null;
}

const input = JSON.parse(readFileSync('/dev/stdin', 'utf-8'));
const command = input.tool_name === 'Bash' ? (input.tool_input?.command ?? '') : '';
if (!/\bgit\b/.test(command) || /\bJJ_GUARD=off\b/.test(command) || process.env.JJ_GUARD === 'off') process.exit(0);

const equivalent = findBlockedCall(command);
if (equivalent) {
  process.stderr.write(
    `jj-guard: this repository uses jj (Jujutsu) alongside git.\n\n` +
      `Detected: ${command.slice(0, 80)}\n\n${equivalent}\n\n` +
      `To use git anyway, put JJ_GUARD=off in front of the command, then run \`jj git import\`.\n`,
  );
  process.exit(2);
}
