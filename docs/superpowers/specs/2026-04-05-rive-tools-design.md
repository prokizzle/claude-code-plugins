# rive-tools Plugin Design

**Date:** 2026-04-05
**Status:** Approved
**Scope:** New plugin — `plugins/rive-tools/`

---

## Overview

`rive-tools` is an internal Claude Code plugin that bridges Rive animation files (`.riv`) and mobile codebases. It provides type-safe wrapper generation, binding validation, and file diffing for Swift (iOS) and Kotlin (Android) projects.

The plugin follows the `font-tools` pattern: a local MCP server bundled inside the plugin directory, declared in `plugin.json`, with a `setup.sh` that builds it.

---

## Three-Level Architecture

### Level 1 — Mustache Templates

Stateless templates that transform a `RivManifest` JSON object into platform-specific code:

- `templates/swift-viewmodel.mustache` — Swift `enum` with nested `Artboard`, `StateMachine`, `Input` namespaces
- `templates/kotlin-compose.mustache` — Kotlin `object` with equivalent structure
- `templates/json-manifest.mustache` — JSON dump of the full manifest (used by diff and CI)

### Level 2 — MCP Server + CLI (`rive-mcp/`)

A local TypeScript project (compiled to `dist/`) with a 3-layer internal structure:

```
rive-mcp/src/
  core/
    parser.ts      # loadRiv(path) → RivManifest
    generator.ts   # generate(manifest, platform, templatePath?) → string
    validator.ts   # validate(manifest, codeDir) → ValidationResult[]
    differ.ts      # diff(manifestA, manifestB) → RivDiff
    types.ts       # RivManifest, Input, StateMachine, Artboard, etc.
  cli/
    index.ts       # bin: rive-tools inspect|generate|validate|diff
  mcp/
    index.ts       # MCP server exposing same 4 operations as tools
```

`core/` has no CLI or MCP dependencies — both entry points import from it only.

### Level 3 — Hooks & CI (documented, not automated)

Setup instructions in `references/setup.md` for:
- PostToolUse hook: auto-regenerate wrappers when a `.riv` file is written
- Xcode Run Script build phase: fail build on stale bindings
- Gradle task: equivalent for Android
- GitHub Actions: `rive-tools validate` as a PR check

---

## Parser Approach

**`@rive-app/canvas-advanced` + `node-canvas`** — loads `.riv` files as `ArrayBuffer` using Rive's official WASM runtime in Node.js. Reads `file.contents` to extract the full manifest hierarchy. Format-compatible by definition (same runtime Rive's editor uses). No C++ toolchain required.

---

## Operations

### `inspect`
- **MCP:** `inspect_riv(filePath)` → `RivManifest` JSON
- **CLI:** `rive-tools inspect <file.riv>`
- Returns: artboards (with default flag), state machines per artboard, inputs with type (Boolean/Number/Trigger), linear animations

### `generate`
- **MCP:** `generate_wrapper(filePath, platform, templatePath?)` → string
- **CLI:** `rive-tools generate <file.riv> --platform swift|kotlin [--template path]`
- Runs manifest through Mustache template, outputs typed wrapper
- Writes to stdout (CLI) or returns string (MCP)

### `validate`
- **MCP:** `validate_bindings(filePath, codeDir)` → `ValidationResult[]`
- **CLI:** `rive-tools validate <file.riv> --src <dir>` — exits non-zero on failures
- Reports:
  - **Missing bindings:** input/artboard/SM defined in `.riv` but not referenced in code
  - **Stale bindings:** string literals in code that no longer exist in `.riv`

### `diff`
- **MCP:** `diff_riv(oldFilePath, newFilePath)` → `RivDiff` JSON
- **CLI:** `rive-tools diff <old.riv> <new.riv>`
- Detects: added/removed/renamed artboards, added/removed/renamed inputs, input type changes
- Output: structured JSON; CLI pretty-prints as human-readable summary

---

## Generated Code Shape (Swift)

```swift
// Auto-generated from onboarding.riv — do not edit manually
enum OnboardingRive {
    static let fileName = "onboarding"

    enum Artboard {
        static let main = "Main"
    }

    enum StateMachine {
        static let controller = "Controller"
    }

    enum Input {
        static let isLoggedIn = "isLoggedIn"    // Boolean
        static let progress = "progress"         // Number
        static let tapContinue = "tapContinue"  // Trigger
    }
}
```

---

## Plugin Structure

```
plugins/rive-tools/
├── .claude-plugin/
│   └── plugin.json          # declares MCP server + keywords
├── rive-mcp/                # local TypeScript MCP server + CLI
│   ├── src/
│   │   ├── core/            # parser, generator, validator, differ, types
│   │   ├── cli/index.ts
│   │   └── mcp/index.ts
│   ├── tsconfig.json
│   └── package.json
├── templates/
│   ├── swift-viewmodel.mustache
│   ├── kotlin-compose.mustache
│   └── json-manifest.mustache
├── skills/
│   └── rive-tools/
│       └── SKILL.md         # router skill
├── references/
│   ├── inspect.md
│   ├── generate.md
│   ├── validate.md
│   └── setup.md             # Level 3: hooks + build phase + CI
└── setup.sh                 # npm install && npm run build in rive-mcp/
```

---

## `plugin.json` Key Fields

```json
{
  "name": "rive-tools",
  "mcpServers": {
    "rive-mcp": {
      "command": "node",
      "args": ["${CLAUDE_PLUGIN_ROOT}/rive-mcp/dist/mcp/index.js"]
    }
  }
}
```

---

## `setup.sh` Behavior

```bash
cd "$SCRIPT_DIR/rive-mcp"
npm install
npm run build
npm link  # makes rive-tools available on PATH for CLI use
```

---

## Marketplace Registration

Add to `.claude-plugin/marketplace.json` under `"plugins"`:

```json
{
  "name": "rive-tools",
  "source": "./plugins/rive-tools",
  "description": "Type-safe Swift/Kotlin wrapper generation and binding validation for Rive .riv files",
  "version": "1.0.0",
  "category": "design",
  "keywords": ["rive", "animation", "ios", "android", "swift", "kotlin", "code-generation"]
}
```

---

## Dependencies

| Package | Purpose |
|---------|---------|
| `@rive-app/canvas-advanced` | Official Rive WASM runtime for headless .riv parsing |
| `node-canvas` | Canvas implementation for Node.js (required by Rive WASM) |
| `mustache` | Template rendering |
| `@modelcontextprotocol/sdk` | MCP server protocol |
| `commander` | CLI argument parsing |
| `zod` | Input validation for MCP tool args |

---

## Out of Scope (v1)

- Data binding inspection (Rive's newer feature, distinct from state machine inputs)
- Nested artboard traversal
- Animation keyframe extraction
- Web/React wrapper generation
