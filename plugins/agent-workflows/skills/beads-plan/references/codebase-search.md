# Codebase Search

How to find out what a codebase already does before you change it or reason about it. Use what is
available in this session. Never require an install, and never skip this step because one tool is
missing.

## Which tool to use

If you already know the exact text (an identifier, import path or error string), use a text search
and stop here. Otherwise take the first option that is available:

| Order | Option | How to recognize it |
|---|---|---|
| 1 | [Graphify](https://github.com/Graphify-Labs/graphify) | `graphify` is on `PATH` and the project has `graphify-out/graph.json` |
| 2 | Semantic search tool | Any tool in this session that takes a plain-language query and searches the code by meaning |
| 3 | The agent's own code search | A built-in codebase search, or a read-only subagent that can explore the repository |
| 4 | Language server | Go to definition, find references, symbol search. Good for "what calls this" once you have one symbol |
| 5 | `rg` (ripgrep) | `rg` is on `PATH` |
| 6 | `git grep`, or plain `grep -rn` | Always available |

Ask each question with one graph or semantic search tool. A second tool answering the same query adds cost,
not evidence. Moving down the list is right when a tool fails or returns nothing useful.

## Graphify

Graphify reads the project into a graph of files, symbols and the links between them. Ask it from the
project root:

- `graphify query "how are failed uploads retried"` returns the connected code, with a file and line for each link.
- `graphify explain "UploadQueue"` says what one symbol is, what calls it and what it calls.
- `graphify path "UploadQueue" "StorageClient"` shows how two parts connect.

Read `graphify-out/GRAPH_REPORT.md` first for the main parts of an unfamiliar project. A link marked
`EXTRACTED` was read from the code; one marked `INFERRED` or `AMBIGUOUS` is a lead, so open the file
before you rely on it. The graph can be older than the code: confirm a finding in the file you cite.

If the project has no graph, do not build one unasked. Building can take a while and can call a
model. Use the next option.

## Semantic search

Pass a plain-language query, such as "how are failed uploads retried", and the project root if the tool
takes one. Parameter names differ between tools, so read the tool's own schema.

- If the tool needs an index and the project has none, use the next option instead of waiting for one.
- Before you conclude that a pattern is absent, retry with a lower score threshold or a higher
  `limit`. An empty result is often caused by the threshold.

## Text search

Without semantic search, turn the question into words the code is likely to contain:

1. List the likely names: the feature, its synonyms, its user-visible text, its error messages, its
   route, table or event names.
2. Find the files: `rg -il "retry|backoff|reattempt"`, or
   `grep -rnilE "retry|backoff|reattempt" . --exclude-dir=node_modules --exclude-dir=.git`.
3. Read the entry points and follow imports and callers from there.
4. Read `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md` and any architecture notes for stated
   conventions.

Say that the grounding is weaker:

> No semantic search is available. I searched by text only, so conclusions about project
> conventions are less certain.

## What to ask

- How does this area work today: entry points, main flow, key types?
- What convention does this project already follow for this kind of thing: error handling, state,
  persistence, naming, tests?
- What else would a change here touch?

Cite the file, and the symbol where possible, for every finding. A claim about the codebase with no
citation is an assumption, so label it as one.
