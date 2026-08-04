# SourceKit-LSP Configuration

Configures `.sourcekit-lsp/config.json` for Swift projects — SwiftPM packages, Xcode/Tuist projects, and multi-platform targets (iOS, watchOS, tvOS, macOS).

---

## How It Works

SourceKit-LSP merges config from multiple locations, lowest-to-highest priority:

1. `~/.sourcekit-lsp/config.json` — global defaults
2. `~/Library/Application Support/org.swift.sourcekit-lsp/config.json` — macOS system (rarely used)
3. `$XDG_CONFIG_HOME/sourcekit-lsp/config.json` — if set
4. Initialize request options (editor-provided)
5. `.sourcekit-lsp/config.json` in workspace root — **per-project, highest priority**

Always create the workspace-level config. Changes require restarting SourceKit-LSP.

---

## Step 1: Detect Project Type

Check what build system is in use:

```bash
# SwiftPM package
ls Package.swift

# Tuist project
ls Tuist/ Project.swift

# Xcode project (no SwiftPM)
# `ls *.xcodeproj` aborts the whole command under zsh when nothing matches, and
# 2>/dev/null cannot suppress it — the shell fails before ls runs. Use find.
find . -maxdepth 1 \( -name '*.xcodeproj' -o -name '*.xcworkspace' \)
```

---

## Step 2: Create the Config Directory and File

```bash
mkdir -p .sourcekit-lsp
touch .sourcekit-lsp/config.json
```

Add `.sourcekit-lsp/` to `.gitignore` if the config contains machine-specific paths. If the config is portable (no absolute paths), commit it — it improves LSP experience for all contributors.

---

## Step 3: Apply the Right Template

### SwiftPM Package (iOS/watchOS/tvOS multi-platform)

```json
{
  "swiftPM": {
    "configuration": "debug",
    "swiftCompilerFlags": ["-Xfrontend", "-warn-long-expression-type-checking=100"]
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "enabled",
  "cancelTextDocumentRequestsOnEditAndClose": true,
  "swiftPublishDiagnosticsDebounceDuration": 2.0
}
```

### Xcode / Tuist Project (compilation database)

Tuist and some Xcode setups emit a `compile_commands.json`. Point SourceKit-LSP to it:

```json
{
  "compilationDatabase": {
    "searchPaths": ["DerivedData/Build/Intermediates.noindex", ".build"]
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "enabled",
  "cancelTextDocumentRequestsOnEditAndClose": true
}
```

For Tuist projects that use `tuist generate`, the compile commands are in `DerivedData`. Run `tuist generate` before opening the editor.

### Cross-Platform (iOS + watchOS + tvOS targets in one package)

```json
{
  "swiftPM": {
    "configuration": "debug",
    "buildSystem": "native"
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "enabled",
  "preparationBatchingStrategy": {
    "strategy": "fixedTargetBatchSize",
    "batchSize": 2
  },
  "cancelTextDocumentRequestsOnEditAndClose": true,
  "swiftPublishDiagnosticsDebounceDuration": 2.5
}
```

Larger batch sizes speed up initial indexing but consume more CPU. Start at 2, raise to 4 on a high-core machine.

### Fallback (files not in any build target)

Useful for standalone `.swift` files, scripts, or partial packages:

```json
{
  "fallbackBuildSystem": {
    "swiftCompilerFlags": ["-target", "arm64-apple-ios17.0"],
    "sdk": "/Applications/Xcode.app/Contents/Developer/Platforms/iPhoneOS.platform/Developer/SDKs/iPhoneOS.sdk"
  }
}
```

To find the SDK path: `xcrun --show-sdk-path --sdk iphoneos`

---

## Step 4: Tune for Your Machine

### Slow indexing / high CPU

Reduce batch size and switch to lazy preparation:

```json
{
  "backgroundPreparationMode": "enabled",
  "preparationBatchingStrategy": {
    "strategy": "fixedTargetBatchSize",
    "batchSize": 1
  },
  "swiftPublishDiagnosticsDebounceDuration": 3.0,
  "workDoneProgressDebounceDuration": 500
}
```

### Completions timing out

Increase sourcekitd request timeout:

```json
{
  "sourcekitdRequestTimeout": 60.0,
  "semanticServiceRestartTimeout": 120.0
}
```

### Build settings not resolving quickly enough

```json
{
  "buildSettingsTimeout": 30000,
  "buildServerWorkspaceRequestsTimeout": 30.0
}
```

---

## Step 5: Configure Indexing (optional)

### Path remapping (useful in CI / distributed builds)

If index data was built at a different path than your local workspace:

```json
{
  "index": {
    "indexPrefixMap": {
      "/ci/build/path": "/Users/you/repos/myapp"
    },
    "updateIndexStoreTimeout": 120
  }
}
```

### Custom scratch path

Separate the build artifacts from the default `.build` directory:

```json
{
  "swiftPM": {
    "scratchPath": ".build/sourcekit"
  }
}
```

---

## Step 6: Enable Useful Experimental Features

```json
{
  "experimentalFeatures": ["on-type-formatting"]
}
```

- `on-type-formatting` — auto-indents as you type (brace close, newlines)

---

## Step 7: Logging (non-Apple platforms / debugging)

On macOS, SourceKit-LSP logs via the system log. To view:

```bash
log stream --level debug --predicate 'subsystem == "org.swift.sourcekit-lsp"'
```

On Linux or for session replay debugging:

```json
{
  "logging": {
    "level": "debug",
    "privacyLevel": "private",
    "inputMirrorDirectory": "/tmp/sourcekit-lsp/input",
    "outputMirrorDirectory": "/tmp/sourcekit-lsp/output"
  }
}
```

`logging` options are **global only** — they are ignored if placed in a workspace `.sourcekit-lsp/config.json`. Set them in `~/.sourcekit-lsp/config.json`.

---

## Common Workspace Configs by Project Type

### iOS app (SwiftPM-based, Tuist or SPM)

```json
{
  "swiftPM": {
    "configuration": "debug",
    "buildSystem": "native"
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "enabled",
  "cancelTextDocumentRequestsOnEditAndClose": true,
  "swiftPublishDiagnosticsDebounceDuration": 2.0,
  "preparationBatchingStrategy": {
    "strategy": "fixedTargetBatchSize",
    "batchSize": 2
  }
}
```

### Swift Package (library / CLI)

```json
{
  "swiftPM": {
    "configuration": "debug"
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "noLazy",
  "cancelTextDocumentRequestsOnEditAndClose": true
}
```

`noLazy` forces full type checking during preparation — slower but catches more errors during indexing, useful for library development.

### Xcode project without SPM

```json
{
  "defaultWorkspaceType": "compilationDatabase",
  "compilationDatabase": {
    "searchPaths": ["build", "DerivedData"]
  },
  "backgroundIndexing": true,
  "backgroundPreparationMode": "enabled"
}
```

---

## Full Schema Reference

| Key | Type | Default | Notes |
|-----|------|---------|-------|
| `swiftPM.configuration` | `"debug"` \| `"release"` | `"debug"` | Build config for background indexing |
| `swiftPM.scratchPath` | string | `.build` | Build artifacts dir, relative to project root |
| `swiftPM.swiftCompilerFlags` | string[] | `[]` | Passed as `-Xswiftc` flags |
| `swiftPM.cCompilerFlags` | string[] | `[]` | Passed as `-Xcc` flags |
| `swiftPM.cxxCompilerFlags` | string[] | `[]` | Passed as `-Xcxx` flags |
| `swiftPM.linkerFlags` | string[] | `[]` | Passed as `-Xlinker` flags |
| `swiftPM.buildToolsSwiftCompilerFlags` | string[] | `[]` | Flags for Swift build plugins |
| `swiftPM.swiftSDK` | string | — | Cross-compilation SDK identifier |
| `swiftPM.triple` | string | — | Target triple, e.g. `arm64-apple-ios17.0` |
| `swiftPM.sdk` | string | — | Explicit SDK path |
| `swiftPM.toolsets` | string[] | `[]` | SwiftPM `--toolset` equivalents |
| `swiftPM.traits` | string[] | `[]` | Package traits to enable |
| `swiftPM.disableSandbox` | bool | `false` | Disable subprocess sandboxing (for nested sandboxes) |
| `swiftPM.buildSystem` | `"native"` \| `"swiftbuild"` | `"native"` | Which SwiftPM build system to use |
| `compilationDatabase.searchPaths` | string[] | `[]` | Extra dirs to search for `compile_commands.json` |
| `fallbackBuildSystem.swiftCompilerFlags` | string[] | `[]` | Flags for unmanaged Swift files |
| `fallbackBuildSystem.cCompilerFlags` | string[] | `[]` | Flags for unmanaged C files |
| `fallbackBuildSystem.cxxCompilerFlags` | string[] | `[]` | Flags for unmanaged C++ files |
| `fallbackBuildSystem.sdk` | string | inferred | SDK for fallback files |
| `buildSettingsTimeout` | int (ms) | — | Wait before using fallback build settings |
| `clangdOptions` | string[] | `[]` | Extra args passed to clangd |
| `index.indexPrefixMap` | `{string: string}` | `{}` | Remap build-time paths to local paths |
| `index.updateIndexStoreTimeout` | int (sec) | — | Timeout for index store updates |
| `logging.level` | `"debug"` \| `"info"` \| `"default"` \| `"error"` \| `"fault"` | `"default"` | Global only |
| `logging.privacyLevel` | `"public"` \| `"private"` \| `"sensitive"` | `"public"` | Global only |
| `logging.inputMirrorDirectory` | string | — | Log all stdin to this dir. Global only |
| `logging.outputMirrorDirectory` | string | — | Log all stdout to this dir. Global only |
| `defaultWorkspaceType` | `"buildServer"` \| `"compilationDatabase"` \| `"swiftPM"` | auto | Override workspace type detection |
| `generatedFilesPath` | string | — | Where macro expansions and generated interfaces go |
| `backgroundIndexing` | bool | `true` | Enable background indexing |
| `backgroundPreparationMode` | `"build"` \| `"noLazy"` \| `"enabled"` | `"enabled"` | How targets are prepared |
| `cancelTextDocumentRequestsOnEditAndClose` | bool | — | Cancel in-flight requests on edit/close |
| `reportSyntacticHighlightInSemanticTokens` | bool | `false` | Include syntactic tokens in semantic token response |
| `experimentalFeatures` | `("on-type-formatting" \| "structured-logs")[]` | `[]` | Opt-in experimental features |
| `swiftPublishDiagnosticsDebounceDuration` | number (sec) | — | Wait after edit before computing diagnostics |
| `workDoneProgressDebounceDuration` | number (ms) | — | Wait before showing work-done progress indicator |
| `sourcekitdRequestTimeout` | number (sec) | — | Max time for a sourcekitd request |
| `semanticServiceRestartTimeout` | number (sec) | — | Restart sourcekitd/clangd if request exceeds this |
| `buildServerWorkspaceRequestsTimeout` | number (sec) | — | Timeout for build server target/source requests |
| `preparationBatchingStrategy.strategy` | `"fixedTargetBatchSize"` | single | Batch strategy type |
| `preparationBatchingStrategy.batchSize` | int | 1 | Targets per batch |

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| No completions, everything red | Background indexing not complete or wrong workspace type | Set `backgroundIndexing: true`, check `defaultWorkspaceType` |
| Completions very slow | sourcekitd timing out | Increase `sourcekitdRequestTimeout` |
| CPU pegged during open | Too many targets prepared in parallel | Set `batchSize: 1` |
| Diagnostics lag on every keystroke | Debounce too low | Increase `swiftPublishDiagnosticsDebounceDuration` to 2–3 |
| LSP restarts constantly | sourcekitd crashing | Set `semanticServiceRestartTimeout: 120`, check logs via `log stream` |
| Wrong SDK for cross-compilation | `triple` or `sdk` not set | Explicitly set `swiftPM.triple` and `swiftPM.sdk` |
| Macro expansions not navigable | No `generatedFilesPath` set | Set a writable path like `.build/generated` |
| Logging not working | Using workspace config for `logging` | Move `logging` block to `~/.sourcekit-lsp/config.json` |
