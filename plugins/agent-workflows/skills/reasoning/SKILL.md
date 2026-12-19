---
name: reasoning
description: "Use when making sense of a problem, debugging, choosing between approaches, planning a feature or weighing trade-offs. Picks the mode from the situation (diagnose for a stack trace or failing test, decide for a choice between options, standalone otherwise) and grounds every conclusion in earlier decisions and the codebase's existing conventions. Works with written notes alone; the thinking-graph MCP server is optional."
---

# Structured Reasoning

Routes to the right reasoning mode. A mode name in the request selects it explicitly. With no mode
name, **detect the mode from the situation** instead of defaulting blindly.

## Step 0: Detect the mode

First match wins:

| Signal in the request or context | Mode |
|---|---|
| A stack trace, failing test output, error message, or "why is X broken / not working / failing" | `diagnose` |
| Two or more named options, "should I", "X vs Y", "which approach", or a question whose answer is a commitment the codebase will carry | `decide` |
| Anything else: open-ended sense-making | standalone |

Say which mode you picked and why, in one line, before starting. The user can redirect in one word;
silently picking the wrong frame wastes a whole pass.

**Two modes can apply.** A bug whose fix is a real architecture choice is `diagnose` first (find the
root cause), then `decide` (choose the fix). Run them in that order rather than blending them.

**Not a reasoning task:** "clean this up", "this looks AI-generated", or an anti-slop pass over
existing code, design or text. Use the `makeover` skill from the `anti-slop` plugin. If it is not
installed, say so, then offer an ordinary cleanup review of the files the user names.

## Tools

Nothing needs to be installed.

- **Notes.** Every mode keeps typed, numbered notes in the conversation. If the optional
  thinking-graph MCP server (`npx -y @feelingmindful/thinking-graph`) is connected, the same notes
  go there too and can be recalled in later sessions.
- **Codebase search.** Use the best search available, down to plain `grep`. See
  `references/codebase-search.md`.
- **Library docs and web.** Use whatever docs or web lookup the session has.

When something is missing, take the fallback, say so in one line, and continue.

## Modes

Every mode follows the 7 steps in `references/protocol.md`: Recall, Search, Frame, Reason, Research,
Decide, Learn. Read that file first, then apply the changes below.

### Standalone

Follow the protocol as written.

### `diagnose`

Frame the problem as a bug investigation:

- **Step 2 (Search):** ask "how does [feature] work, and what breaks if it is wrong?"
- **Step 3 (Frame):** type the first note as `detection`, not `thought`.
- **Step 4 (Reason):** use `code_fact` for observations and `assumption` for hypotheses. Use codebase
  search to trace impact chains and hidden dependencies.
- **Step 6 (Decide):** the decision is the root cause plus the fix. The consistency gate still
  applies: a fix that departs from an existing convention needs a stated reason.

### `decide`

Frame the problem as an architecture decision:

- **Step 2 (Search):** ask "how is [area] implemented today, and what convention does the project
  follow?" The constraint list from this step is what the decision must answer to.
- **Step 3 (Frame):** type the first note as `thought`, describing the decision to make.
- **Step 4 (Reason):** write `assumption` notes for each option's trade-offs. Use codebase search for
  the impact of each proposed change.
- **Step 5 (Research):** always do it. Check current library docs and existing implementations.
- **Step 6 (Decide):** type the conclusion as `decision`, linked by `depends_on` to the key
  trade-offs, plus `supersedes` or `violates` where the consistency gate calls for them.
- **Step 7 (Learn):** always propose the lesson. Architecture decisions are worth keeping, but write
  one to a tracked project file only after the user agrees.
