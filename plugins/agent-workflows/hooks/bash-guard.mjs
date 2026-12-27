/**
 * PreToolUse:Bash guard, second stage: blocks commands that fail SILENTLY.
 *
 * Design rule, from evidence: block what fails silently, ignore what fails loudly. A loud failure
 * (command not found, non-zero exit) teaches the model to correct itself in one turn; a hook there
 * only adds latency and trains bypass. Each rule below stops a wrong answer that looks like a right one.
 *
 * Rules see parsed commands, not text, so a commit message or a heredoc that mentions a bad command
 * passes. docs/failures/ in the repository has the evidence behind each rule.
 *
 * Reads the tool call as JSON on stdin. Exit 0 allows, exit 2 blocks with a message on stderr.
 * Bypass: BASH_GUARD=off in the command, or in the environment.
 * Fails OPEN: an internal error prints a note and allows the command.
 */

import { readFileSync } from 'node:fs';
import { parseCommands } from './shell-words.mjs';

/** Search tools where `-g` goes before a glob. For compilers it means debug symbols. */
const GLOB_SEARCH_TOOLS = new Set(['rg', 'ugrep', 'ug', 'fd', 'fdfind']);
const REPO_OPTIONS = new Set(['-R', '--repo']);
const GLOB_OPTION = /^(?:--include|--exclude|--glob)$/;
const GLOB_OPTION_WITH_VALUE = /^(?:--include|--exclude|--glob)=/;

/** Values of an option given as `--name value` or `--name=value`. */
function optionValues(words, name) {
  return words.flatMap(({ text }, i) => {
    if (text === name) return words[i + 1] ? [words[i + 1].text] : [];
    return text.startsWith(`${name}=`) ? [text.slice(name.length + 1)] : [];
  });
}

// An issue's state object is {"name": ...} only. There is no `type` key, so the filter matches nothing
// and exits 0. Measured on a live team: --state backlog gave 15 issues, --filter state.type=backlog gave 0.
function filtersOnStateType({ program, args }) {
  return program === 'linear-cli' && optionValues(args, '--filter').some((v) => v.includes('state.type='));
}

// gh pr view reads GraphQL: author.login has no [bot] suffix, and .id is a PRR_ node id that 404s on the
// REST dismissals path. A bot-review sweep built on it matches nothing and reports success.
function readsReviewsFromGraphql({ program, args }) {
  const words = args.filter(({ text }, i) => !REPO_OPTIONS.has(text) && !REPO_OPTIONS.has(args[i - 1]?.text));
  const isPrView = words.some(({ text }, i) => text === 'pr' && words[i + 1]?.text === 'view');
  return program === 'gh' && isPrView && optionValues(args, '--json').some((v) => v.split(',').includes('reviews'));
}

// zsh expands the pattern against the current folder before the tool sees it. With one match,
// `-g *.md` becomes `-g only-file.md`: a plausible but wrong result.
function hasUnquotedGlob({ program, args }) {
  if (program === 'noglob') return false;
  return args.some((word, i) => {
    if (!word.hasGlob) return false;
    const option = args[i - 1]?.text ?? '';
    return GLOB_OPTION_WITH_VALUE.test(word.text) || GLOB_OPTION.test(option) || (option === '-g' && GLOB_SEARCH_TOOLS.has(program));
  });
}

const RULES = [
  {
    matches: filtersOnStateType,
    message: `BLOCKED: 'linear-cli --filter state.type=' always returns []. The issue state object has no
'type' key, so this matches nothing and exits 0 with no error.

  Use a real state NAME instead:   --state Backlog | --state Todo | --state "In Progress" | --state Done
  Names vary per team; resolve first: linear-cli statuses list --team <KEY> --output json --no-pager`,
  },
  {
    matches: readsReviewsFromGraphql,
    message: String.raw`BLOCKED: 'gh pr view --json reviews' gives GraphQL shapes that silently break bot-review logic.
  - author.login has the [bot] suffix STRIPPED, so a test("\\[bot\\]$") filter matches nothing
  - .id is a GraphQL node id (PRR_...) which 404s against the REST dismissals endpoint

  Use REST, which returns .user.login WITH the suffix and a numeric .id:
    gh api "repos/$OWNER_REPO/pulls/$PR_NUM/reviews"`,
  },
  {
    matches: hasUnquotedGlob,
    message: `BLOCKED: unquoted glob in a search filter. zsh expands it before the tool runs.
With one matching file the pattern silently collapses to that filename and scopes the search to it;
with none, zsh aborts the command. Either way the result is wrong, not empty.

  Quote it:   --include='*.md'   --glob='*.ts'   -g '*.py'`,
  },
];

function findViolation(input) {
  const command = JSON.parse(input).tool_input?.command ?? '';
  if (command.includes('BASH_GUARD=off') || process.env.BASH_GUARD === 'off') return null;
  const commands = parseCommands(command);
  return RULES.find((rule) => commands.some(rule.matches)) ?? null;
}

try {
  const violation = findViolation(readFileSync(0, 'utf-8'));
  if (violation) {
    process.stderr.write(`${violation.message}\nOverride for this one call by prefixing BASH_GUARD=off\n`);
    process.exitCode = 2;
  }
} catch (error) {
  process.stderr.write(`bash-guard: could not check this command, so it was allowed (${error.message})\n`);
}
