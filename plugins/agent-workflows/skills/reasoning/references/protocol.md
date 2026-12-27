# Reasoning Protocol

Seven steps for a problem that is not immediately clear: Recall, Search, Frame, Reason, Research,
Decide, Learn. Do not use it for simple lookups or single-file edits with an obvious fix.

| Step | Question |
|---|---|
| 1. Recall | What do we already know? |
| 2. Search | What does the codebase do today, and what convention does it follow? |
| 3. Frame | What are we trying to find out? |
| 4. Reason | What follows from what? |
| 5. Research | What do we still not know, and who does? |
| 6. Decide | What is the conclusion, and does it fit with earlier ones? |
| 7. Learn | What should outlast this session? |

Not every task needs every step:

| Scenario | Minimum steps |
|---|---|
| Quick debug | recall, search, reason (2-3 notes), decide |
| Bug investigation | recall, search, frame, reason, decide |
| Architecture decision | all seven |
| Strategy or trade-off | all seven |
| Learning a new codebase | recall, search, reason (link the facts), learn |
| Audit or specialized task | recall, search, frame, use a matching skill (step 5), learn |

## Keeping notes

Write the notes in the conversation. Each note has a number, a type, the claim, its source and its
links to earlier notes:

```
N1 code_fact: uploads retry three times with no delay (src/upload/client.ts, sendWithRetry)
N2 detection: uploads fail in bursts after a server restart
N3 assumption: all clients retry at the same moment (supports N2, depends_on N1)
```

Pick the most specific type:

| Type | Use when |
|---|---|
| `thought` | General reasoning step |
| `assumption` | Something you believe but have not verified |
| `decision` | A choice between alternatives |
| `code_fact` | Something observed in the codebase, with its file |
| `detection` | A problem or smell you have identified |
| `tech_debt` | Something to fix later |
| `insight` | A realization worth remembering |
| `pattern` | A recurring approach that works |
| `research` | A finding from docs or the web, with its source |

Link notes by what they mean to each other:

| Link | Meaning |
|---|---|
| `depends_on` | This requires that to be true |
| `supports` | This provides evidence for that |
| `contradicts` | These cannot both be true |
| `refines` | This is a more specific version of that |
| `supersedes` | This replaces that |
| `violates` | This breaks a principle or convention |
| `addresses` | This fixes or resolves that problem |

If the thinking-graph tools are connected, also record the notes there. See
[With thinking-graph](#with-thinking-graph). Without them, nothing else changes.

## Step 1: Recall

Before thinking, check what is already settled. Look in whichever of these exist, in parallel where
you can:

- Earlier in this conversation.
- The project's own notes: `AGENTS.md`, `CLAUDE.md`, decision records, design documents.
- Git history for the area: `git log --oneline -- <path>`, and the commit or pull request that
  introduced the behavior.
- A memory or past-conversation search tool, if the session has one.
- thinking-graph, and knowledge-graph over the same vault, if connected.

List the earlier decisions that apply. Step 6 checks the conclusion against them. If nothing turns
up, say so and go on. Do not derive again what is already established.

## Step 2: Search the codebase

Find out how this codebase handles the area now. The result is the set of **constraints** the
decision has to answer to. Choose a search tool with `references/codebase-search.md`.

Ask two separate questions:

- **2a. How does this area work today?** Entry points, main flow, key types.
- **2b. What convention does this project already follow for this kind of thing?** Error handling,
  state, persistence, naming.

2b is usually skipped, and it matters most. Decisions that ignore an established convention produce
code that is reasonable piece by piece and incoherent as a whole.

Record each finding as a `code_fact` with the file, and ideally the symbol, it came from. With no
citation it is an `assumption`, so label it that way.

Before moving on, state the constraints:

> Existing conventions this decision must follow, or explicitly justify departing from:
> 1. <convention> — `<file:symbol>`
> 2. ...

If there are none, say so. A greenfield area is a real finding.

## Step 3: Frame

Write down the problem or question in one or two sentences, with the most specific type. If the
framing itself is unverified, type it as an `assumption`.

## Step 4: Reason

Build the argument one note at a time, and link each note to the ones it rests on. After every two
or three notes, check that the last ones are linked to something. An unlinked chain of thoughts is a
diary, not an argument.

Name the design principle when a note is about breaking one, for example `violates DRY` or
`violates SRP`.

Try to disprove your leading explanation before you accept it: ask what you would expect to see if
it were wrong, then look for that.

## Step 5: Research

When you reach something you do not know, look it up rather than guess:

- **Library or framework behavior:** a docs lookup tool if the session has one, otherwise the
  official documentation on the web. Check it against the version the project uses.
- **Facts, comparisons, current state:** web search. Prefer primary sources.
- **A specialized job** such as an accessibility audit: look through the skills available in this
  session. A skill gives you steps to follow; research gives you information. If none fits, do the
  work directly.

Record each finding as a `research` note with its source and your confidence (high, medium, low). If
you have no web or docs access, keep the claim as an `assumption` and tell the user what to verify.

## Step 6: Decide

**Run the consistency gate first.** Check the conclusion against the earlier decisions from Step 1
and the constraints from Step 2:

| Situation | What to do |
|---|---|
| **Agrees** with earlier decisions and follows conventions | Record it. Link it to the decisions it builds on. |
| **Conflicts with an earlier decision**, and is better | Record it with a `supersedes` link. Say *what changed* since then: a new constraint, new information, or a reason that no longer holds. Without that, replacing a decision looks the same as forgetting it. |
| **Conflicts with an earlier decision** that still holds | Keep the earlier decision. Note why the alternative was reconsidered and rejected. |
| **Departs from a codebase convention** | Allowed, never silently. Add a `violates` link to the `code_fact` and state the justification. If you cannot give one, follow the convention. |
| **Unresolved**: both sides defensible, not enough evidence | Do not force it. Record an `assumption` naming the evidence that would settle it, and bring the open question to the user. |

Then record the conclusion as a `decision`, with links to everything it depends on:

```
N9 decision: add jittered backoff in sendWithRetry
   (addresses N2, depends_on N3 and N7, supersedes the fixed retry count in docs/decisions/004.md)
```

**Report the gate result to the user** in one line with the decision: which earlier decisions it
builds on, which it supersedes, and any convention it departs from. That line lets the user review
the decision without reading every note.

## Step 7: Learn

If a conclusion took effort to reach, propose it as a lesson: the conclusion, the reason, the date.
Put it in your final answer.

- If the project already has a place for this (decision records, a lessons file, or a section for it
  in `AGENTS.md` or `CLAUDE.md`), name the file, show the exact entry in that file's format, and ask
  whether to add it. **Write to a tracked project file only after the user agrees.** Agreeing with
  the decision itself is not agreement to this edit. With no answer, leave the file unchanged.
- If it has none, do not create one. The user can decide where the lesson goes.
- If thinking-graph is connected, also store it there. That needs no question, because it does not
  edit the project's tracked files.

Keep only what will still be true and useful later. Progress notes do not qualify.

## With thinking-graph

Optional. The server runs with `npx -y @feelingmindful/thinking-graph`. Do not install it unasked. It
is connected if the session has tools whose names end in `think`, `relate`, `recall`, `learn` and
`research`. If a call fails, go on with the written notes.

By default it stores data in `.premium/thinking` under its working directory, and `learn` also writes
Markdown files to `~/.premium/vault`. `THINKING_GRAPH_DATA_DIR` and `THINKING_GRAPH_VAULT_PATH`
change those paths.

| Step | Call |
|---|---|
| 1 | `recall({ query: "<topic>", crossProject: true })` and `recall({ type: "decision", query: "<related area>" })` |
| 2, 3, 4, 6 | `think`, with the note's type |
| 1, optional | `kg_search({ query: "<topic>", limit: 5 })`, a search by meaning and keyword over the same vault, from the separate [knowledge-graph](https://github.com/prokizzle/knowledge-graph) server. Skip it if no tool has that name |
| 4 | `relate`, to link notes after the fact |
| 5 | `research` |
| 5, optional | `recommend-skills({ query: "<the job>" })`, to find a skill for a specialized job. Use only skills that are installed |
| 7 | `learn`. After an audit or another specialized skill, store its findings with `type: "skill_result"` |

```
think({
  thought: "<the note>",
  type: "decision",
  thoughtNumber: 5,
  totalThoughts: 5,
  nextThoughtNeeded: false,
  relates: [{ type: "depends_on", targetId: "<nodeId returned by an earlier call>" }]
})

relate({
  sourceId: "<nodeId>",
  targetId: "?DRY",
  type: "violates",
  reasoning: "The same retry loop exists in three clients"
})

learn({
  content: "<the lesson>",
  type: "insight",
  relates: [{ type: "refines", targetId: "<decision nodeId>" }]
})
```

- In `relate`, a `?` prefix finds a node by content. Common design principles are already in the
  graph: `?DRY`, `?YAGNI`, `?KISS`, `?single responsibility`, `?separation of concerns`.
- The server also accepts the node types `principle` and `skill_result`, and the links `similar_to`,
  `located_in`, `detected_by` and `invoked_by`. It rejects any other value.
- `learn` types: `insight` and `pattern` apply across projects. `code_fact` is for this codebase, so
  include `filePath`. `tech_debt` takes `severity`, `effort` and `impact`.
- `research({ query, intent })` returns a plan, mostly `parallel-cli` commands, and a `researchId`.
  Intents: `fact_check`, `compare`, `explore`, `how_to`, `current_state`,
  `grounded_qa` (questions answered from a NotebookLM notebook). If a tool the plan names is not
  installed, do the search with the tools you have. Then store the results with
  `research({ query, researchId, findings: [{ content, source, confidence }] })`.
- `think` may suggest skills by name. Ignore any that are not installed.

## Mistakes to avoid

- Starting from nothing when the project has already settled the question.
- Framing a problem without looking at the codebase.
- Typing every note as `thought`. An unverified claim is an `assumption`, and a choice is a
  `decision`.
- Using a research result without recording where it came from.
- Reaching a conclusion and moving on without Step 7.
- Editing a decision record, `AGENTS.md` or `CLAUDE.md` in Step 7 without the user's yes.
