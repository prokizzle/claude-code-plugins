# Claude Code Automation Setup

Analyze the user's codebase and recommend Claude Code hooks, permissions, and automation. Invokes the `claude-automation-recommender` skill with project-specific context, then helps the user configure the recommendations.

## Step 1: Gather Project Context

Before invoking the recommender, collect:

1. **Tech stack** — detect from project files (same signals as setup-coderabbit)
2. **CLAUDE.md** — read if it exists, note architecture patterns, build commands, test commands
3. **Existing hooks** — check `.claude/settings.json` and `.claude/settings.local.json` for any configured hooks
4. **Git workflow** — check for branch protection, PR templates, CI workflows
5. **Formatter/linter** — detect which formatters run (SwiftFormat, Prettier, ESLint, ktlint, Black, gofmt)

## Step 2: Invoke claude-automation-recommender

Run the `claude-automation-recommender` skill with the collected context:

```
/claude-automation-recommender
```

This skill analyzes the codebase and produces recommendations for:
- **PreToolUse hooks** — validation before tool execution (e.g., block writes to protected files)
- **PostToolUse hooks** — auto-format after edits (e.g., SwiftFormat on .swift, Prettier on .ts)
- **Stop hooks** — final verification when a session ends
- **Permissions** — which tools to allow/deny automatically
- **Environment variables** — what to set for the development workflow

## Step 3: Review and Customize Recommendations

Present the recommendations to the user, grouped by category:

### Auto-formatting hooks (PostToolUse)

Based on detected formatters, recommend hooks that run after file edits:

| Detected formatter | Hook |
|---|---|
| SwiftFormat | `swiftformat $FILE` after .swift edits |
| Prettier | `npx prettier --write $FILE` after .ts/.tsx/.js/.jsx/.css edits |
| ktlint | `ktlint -F $FILE` after .kt edits |
| Black | `black $FILE` after .py edits |
| gofmt | `gofmt -w $FILE` after .go edits |
| rustfmt | `rustfmt $FILE` after .rs edits |

### Validation hooks (PreToolUse)

Recommend based on project patterns:
- Block writes to lock files (`package-lock.json`, `Podfile.lock`, `*.resolved`)
- Block writes to generated files (`*.generated.*`, `*.g.dart`)
- Block writes to vendored code (`vendor/`, `Pods/`)
- Warn on writes to migration files (suggest review)

### Build verification hooks (Stop)

Recommend based on build system:
- iOS: `tuist build` or `xcodebuild build` before session end
- Android: `./gradlew build` before session end
- Web: `npm run build` or `npx tsc --noEmit` before session end
- Python: `pytest` before session end

### Permission recommendations

Based on project needs:
- Allow `npm test`, `npm run build`, `npx tsc` for web projects
- Allow `./gradlew test`, `./gradlew build` for Android
- Allow `tuist generate`, `tuist build` for iOS
- Allow `pytest`, `ruff check` for Python
- Allow `go test ./...`, `go build ./...` for Go

## Step 4: Apply Configuration

For each accepted recommendation, use the `update-config` skill to configure it:

```
/update-config add PostToolUse hook: run swiftformat on .swift files after Edit
/update-config add permission: allow npm test
```

Or write directly to `.claude/settings.json` / `.claude/settings.local.json` following the user's preference for project-level vs user-level settings.

## Step 5: Discover and Install Skills

Run `/find-skills` to discover skills that match the project's tech stack and domain.

Based on the detected stack from Step 1, search for skills in these categories:

| Detected stack | Skill search queries |
|---|---|
| iOS/Swift | `swift`, `swiftui`, `ios`, `xcode`, `tuist` |
| Android/Kotlin | `kotlin`, `android`, `compose`, `gradle` |
| Next.js | `nextjs`, `react`, `typescript`, `vercel` |
| React Router | `react-router`, `react`, `vite`, `typescript` |
| Astro | `astro`, `typescript`, `content` |
| Python | `python`, `django`, `fastapi`, `pytest` |
| Go | `golang`, `go` |
| Rust | `rust`, `cargo` |

Also search by the **app domain** (what the user is building):
- If health/fitness → search `health`, `fitness`, `wellness`
- If e-commerce → search `ecommerce`, `stripe`, `payments`
- If SaaS → search `saas`, `auth`, `billing`, `dashboard`
- If social/messaging → search `realtime`, `messaging`, `social`
- If content/media → search `cms`, `content`, `media`, `video`
- If fintech → search `finance`, `payments`, `security`
- If education → search `education`, `learning`
- If game → search `game`, `spritekit`, `animation`

Present discovered skills to the user:

```
Recommended skills for your project:

Stack-based:
  ✓ swiftui-patterns — SwiftUI architecture patterns
  ✓ axiom-ios-testing — iOS test patterns
  ✓ swift-concurrency-6-2 — Swift 6.2 concurrency

Domain-based:
  ✓ sentry-cocoa-sdk — Crash reporting for iOS
  ✓ app-store-optimization — ASO toolkit

Install these? [all / select / skip]
```

For each accepted skill, install it. If the user has the skill-creator or plugin-dev plugins, note that they can create custom skills for project-specific patterns later.

## Step 6: Verify

After configuration:
1. Show the user what was added to settings
2. Test one hook by making a small edit and verifying the formatter runs
3. Suggest the user commits `.claude/settings.json` if project-level

## Step 7: Document in CLAUDE.md

If CLAUDE.md exists, suggest adding a section documenting the configured automation:

```markdown
## Automation

### Hooks
- PostToolUse: SwiftFormat runs on .swift files after edits
- PostToolUse: Prettier runs on .ts/.tsx files after edits

### Permissions
- Allowed: npm test, npm run build, npx tsc --noEmit
- Allowed: tuist generate, tuist build
```

If CLAUDE.md doesn't exist, suggest creating one with the automation section plus build commands and architecture notes.
