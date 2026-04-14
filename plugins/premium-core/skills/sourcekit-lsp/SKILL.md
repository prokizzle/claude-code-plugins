---
name: sourcekit-lsp
description: Use when opening a Swift/iOS/macOS project that lacks a .sourcekit-lsp/config.json, when code intelligence (completions, hover, go-to-definition) is missing or slow, or when explicitly asked to configure SourceKit-LSP background indexing
---

# SourceKit-LSP Setup

Configure `.sourcekit-lsp/config.json` so that background indexing runs automatically while you code, enabling the `LSP` tool for hover, go-to-definition, find-references, and workspace symbol search without requiring a full build.

## How to Use

Read the full reference and follow it step-by-step:

> **Reference:** `references/sourcekit-lsp.md`

The reference covers:
- Project type detection (SwiftPM, Tuist, Xcode, fallback)
- Per-project config templates with `backgroundIndexing: true`
- Tuning for machine speed (batch size, debounce, timeouts)
- `.gitignore` guidance (commit if no absolute paths, otherwise ignore)
- Troubleshooting (CPU pegged, completions timing out, diagnostics lag)

## Quick Orientation

After creating `.sourcekit-lsp/config.json`, the LSP tool becomes queryable mid-session:

| LSP operation | When to use |
|---|---|
| `hover` | Get the type + docs for a symbol before editing it |
| `goToDefinition` | Navigate to a type or function definition |
| `findReferences` | Check all call sites before a rename or refactor |
| `workspaceSymbol` | Search the whole index by name |
| `documentSymbol` | Get the full outline of a file |
| `incomingCalls` / `outgoingCalls` | Understand call chains |

## After Setup

Announce to the user:
1. What config was created and which template was used
2. That SourceKit-LSP needs a restart (or editor reload) to pick it up
3. That background indexing will warm up over the next 1–3 minutes — queries work immediately but improve as the index builds
