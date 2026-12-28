/**
 * PreToolUse:Bash guard, second stage: blocks commands that fail SILENTLY, and repairs one that fails loudly.
 *
 * Design rule, from evidence: block what fails silently, ignore what fails loudly. A loud failure
 * (command not found, non-zero exit) teaches the model to correct itself in one turn; a hook there
 * only adds latency and trains bypass. Each rule below stops a wrong answer that looks like a right one.
 *
 * The repair is for `--include=*.ts`, which zsh rejects with an error. It saves the agent a turn. When
 * several hooks rewrite one command, Claude Code keeps only the rewrite that finishes last, so a repair can
 * be lost. That is harmless here, because the error comes back. A silent failure must be blocked instead.
 *
 * Rules see parsed commands, not text, so a commit message or a heredoc that mentions a bad command
 * passes. docs/failures/ in the repository has the evidence behind each rule.
 *
 * Reads the tool call as JSON on stdin. Exit 0 allows, with the repaired input as JSON on stdout if there
 * is one. Exit 2 blocks with a message on stderr.
 * Bypass: BASH_GUARD=off in the command, or in the environment.
 * Fails OPEN: an internal error prints a note and allows the command.
 */

import { readFileSync } from 'node:fs';
import { parseCommands } from './shell-words.mjs';

/** Search tools where `-g` goes before a glob. For compilers it means debug symbols. */
const GLOB_SEARCH_TOOLS = new Set(['rg', 'ugrep', 'ug', 'fd', 'fdfind']);
const REPO_OPTIONS = new Set(['-R', '--repo']);
const OUTPUT_TRIMMERS = new Set(['tail', 'head']);
/** `|` or `|&`, also after the `)` of a subshell. */
const PIPE = /^\)*\|&?\n*$/;
/** `;` or a new line, also after the `)` of a subshell. */
const ENDS_PIPELINE = /^\)*[;\n][;\n(]*$/;
/** pipefail, pipe_fail, PIPESTATUS (bash) and pipestatus (zsh), anywhere in the command. */
const HANDLES_PIPE_STATUS = /pipe_?(?:fail|status)/i;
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
    if (word.globs.length === 0) return false;
    const option = args[i - 1]?.text ?? '';
    return GLOB_OPTION.test(option) || (option === '-g' && GLOB_SEARCH_TOOLS.has(program));
  });
}

// After `test | tail -5`, `$?` is the status of tail, which is 0 whether the tests passed or not. Only tail
// and head: the status of a last command such as grep or node is often the one that is wanted.
function readsStatusOfTail({ readsStatus, before, previous }, source) {
  return (
    readsStatus &&
    ENDS_PIPELINE.test(before) &&
    OUTPUT_TRIMMERS.has(previous?.program) &&
    PIPE.test(previous.before) &&
    !HANDLES_PIPE_STATUS.test(source)
  );
}

/**
 * Escapes the globs in `--include=*.ts` and similar. A backslash, unlike quotes around the value, leaves
 * `$DIR` and `{ts,tsx}` working.
 */
function escapeGlobValues(command, commands) {
  const indexes = commands
    .filter(({ program, isInline }) => program !== 'noglob' && !isInline)
    .flatMap(({ args }) => args.filter(({ text }) => GLOB_OPTION_WITH_VALUE.test(text)).flatMap(({ globs }) => globs))
    .sort((a, b) => a - b);
  const starts = [0, ...indexes];
  return starts.map((start, i) => command.slice(start, starts[i + 1])).join('\\');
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

  Quote it:   --include '*.md'   --glob '*.ts'   -g '*.py'`,
  },
  {
    matches: readsStatusOfTail,
    message: String.raw`BLOCKED: '$?' after '| tail' or '| head' is the status of tail or head, not of the command before it.
It is 0 also when that command failed, so a failed test or build looks like a pass.

  Keep the status:   <command> > out.log 2>&1; rc=$?; tail -5 out.log; echo "exit=$rc"
  Or use pipefail:   set -o pipefail; <command> | tail -5; echo "exit=$?"
  With head, pipefail can report 141 when head stops reading early.`,
  },
];

/** Returns {violation} to block, {updatedInput} to run something else, or {} to leave the command alone. */
function check(input) {
  const toolInput = JSON.parse(input).tool_input ?? {};
  const command = toolInput.command ?? '';
  if (command.includes('BASH_GUARD=off') || process.env.BASH_GUARD === 'off') return {};
  const commands = parseCommands(command);
  const violation = RULES.find((rule) => commands.some((parsed) => rule.matches(parsed, command)));
  if (violation) return { violation };
  const escaped = escapeGlobValues(command, commands);
  return escaped === command ? {} : { updatedInput: { ...toolInput, command: escaped } };
}

try {
  const { violation, updatedInput } = check(readFileSync(0, 'utf-8'));
  if (violation) {
    process.stderr.write(`${violation.message}\nOverride for this one call by prefixing BASH_GUARD=off\n`);
    process.exitCode = 2;
  } else if (updatedInput) {
    // No permissionDecision: the user's permission rules still decide.
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', updatedInput } }));
  }
} catch (error) {
  process.stderr.write(`bash-guard: could not check this command, so it was allowed (${error.message})\n`);
}
