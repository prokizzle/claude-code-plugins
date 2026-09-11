/**
 * The SKILL.md frontmatter rules, in one place.
 *
 * Imported by BOTH the PreToolUse hook (which blocks a bad Write/Edit) and the CI check
 * (which blocks a bad merge). They were going to be written twice — the hook already
 * existed and CI needed the same three rules — and a second copy is how the two drift
 * until one of them is quietly wrong.
 *
 * Rules (from CLAUDE.md):
 *   - only `name` and `description` are allowed
 *   - the whole frontmatter block is at most 1024 chars
 *   - `description` starts with "Use when"
 */

/** Frontmatter block including its `---` fences, or null when there is none. */
export function extractFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---/);
  return match ? { block: match[0], body: match[1] } : null;
}

/**
 * Strips a surrounding quote pair from a YAML scalar.
 *
 * `description: "Use when …"` is valid YAML and common in this repo — a description
 * containing a colon has to be quoted. Testing the prefix against the raw scalar compared
 * `"Use when` to `Use when` and failed, so the hook rejected 23 of the repo's own skills
 * and would block any edit to them. Quoting is a YAML detail, not a description.
 *
 * The closing quote is not always the last character: `description: "Use when …" # note`
 * is valid YAML, and an `endsWith` test treats that as unquoted and then rejects a
 * perfectly legal description. Find the closing quote, honouring YAML's doubled-quote
 * escape (`""` inside a double-quoted scalar, `''` inside a single-quoted one), and ignore
 * whatever follows it.
 */
export function unquoteScalar(value) {
  const trimmed = value.trim();
  const quote = trimmed[0];
  if (quote !== '"' && quote !== "'") return trimmed;

  for (let i = 1; i < trimmed.length; i++) {
    // A double-quoted YAML scalar escapes with a backslash, so `\"` is a literal quote and
    // not the terminator. Without this the scan stops there, finds real text after it rather
    // than a comment, bails, and hands back a still-quoted value — which then fails the
    // prefix check and rejects a valid description.
    if (quote === '"' && trimmed[i] === '\\') {
      i++;
      continue;
    }
    if (trimmed[i] !== quote) continue;
    // A doubled quote is an escaped quote, not the terminator — skip both and keep scanning.
    if (trimmed[i + 1] === quote) {
      i++;
      continue;
    }
    const rest = trimmed.slice(i + 1).trim();
    // Only treat it as closed if nothing but a comment follows. Anything else means the
    // quote was literal text inside an unquoted scalar, so leave the value untouched.
    if (rest === '' || rest.startsWith('#')) {
      return trimmed.slice(1, i).split(`${quote}${quote}`).join(quote);
    }
    return trimmed;
  }
  return trimmed;
}

/**
 * Returns a list of human-readable problems. Empty means valid.
 *
 * `requireFrontmatter` distinguishes the two callers, which genuinely disagree about what a
 * missing `---` block means:
 *
 *   - The PreToolUse hook may be handed an Edit fragment rather than a whole file, where the
 *     absence of frontmatter says nothing — the block is simply outside the edited range.
 *     Blocking there would reject every edit to the body of a valid skill.
 *   - CI always reads a complete file, and the repo contract requires frontmatter. Staying
 *     permissive there would let a SKILL.md with no frontmatter at all pass the required
 *     check, which is the one thing the check exists to prevent.
 *
 * Default stays permissive so the hook's behaviour is unchanged; CI opts in.
 */
export function validateSkillFrontmatter(content, { requireFrontmatter = false } = {}) {
  const fm = extractFrontmatter(content);
  if (!fm) {
    return requireFrontmatter
      ? ['Missing YAML frontmatter. A SKILL.md must open with a `---` block declaring `name` and `description`.']
      : [];
  }

  const issues = [];
  const allowed = new Set(['name', 'description']);

  for (const line of fm.body.split('\n').filter((l) => l.trim())) {
    const key = line.match(/^(\w[\w-]*):/);
    if (key && !allowed.has(key[1])) {
      issues.push(`Disallowed frontmatter field: "${key[1]}". Only "name" and "description" are allowed.`);
    }
  }

  if (fm.block.length > 1024) {
    issues.push(`Frontmatter exceeds 1024 chars (${fm.block.length} chars). Keep it concise.`);
  }

  const desc = fm.body.match(/description:\s*([\s\S]+?)(?=\n\w[\w-]*:|$)/);
  if (desc) {
    const value = unquoteScalar(desc[1]);
    if (!value.startsWith('Use when')) {
      issues.push(`Description must start with "Use when..." — got: "${value.slice(0, 40)}..."`);
    }
  }

  return issues;
}
