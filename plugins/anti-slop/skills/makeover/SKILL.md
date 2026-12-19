---
name: makeover
description: Use when existing code or screens should be cleaned of AI-generated tells, or to de-slop a codebase, folder or branch. Finds, fixes and verifies the tells by editing files, and keeps the current visual direction; a dry run only lists the planned changes. To choose a new look or critique the visual design of a screen, use design instead. For a read-only quality report, use audit instead.
---

# Makeover

Find the signs of generated or careless work in code and interfaces, fix what is safe to fix, and prove that nothing broke.

## The one rule

Fix it without asking, unless the fix changes what a user sees or does and nothing in the project already decides it. Ask about the rest once, together, at the end.

## Modes

- **Full** (default): all steps.
- **Dry run**: when the user says "dry run", "preview" or "just show me". Do steps 1 to 4 and then the report. Edit nothing. The report shows what a full run would do to each finding.

## 1. Prepare

1. Set the scope: the paths the user named, the branch's changed files, or the whole repository. For a large repository, work through one module at a time.
2. Read the project's rules (`README`, `AGENTS.md`, `CLAUDE.md`, lint config, design tokens) and two or three files that represent its style. These decide what "better" means here.
3. Run `git status --short`. Uncommitted work belongs to the user: never discard, stash or reformat it. If a fix would touch a file with uncommitted changes, ask first.
4. Full mode: run the build, type check, lint and tests, and record the result. Without a baseline you cannot tell which failures are yours. If there are no tests, fix only what you can verify another way, and say so.
5. Look for earlier decisions: an earlier makeover report, decision records, and commit messages. If `thinking-graph` is connected, call `recall` for this project too. It is optional; without it, keep the findings as a written list in the conversation.

## 2. Detect the platform

| Platform | Signal |
|---|---|
| `expo` | `expo` or `react-native` in `package.json`. Check this first: these projects also contain React, and often iOS and Android folders |
| `web` | A web framework in `package.json`, HTML pages, or server templates |
| `android` | The Android Gradle plugin in a build file, or an `AndroidManifest.xml` |
| `ios` | Xcode target, `Project.swift`, `project.yml` or `Package.swift` that targets iPhone |
| `ipados` | The same, with iPad in the device family (`TARGETED_DEVICE_FAMILY` contains `2`). Load with `ios` |
| `macos`, `watchos`, `tvos` | The same, with a target for that system |

Load `references/platforms/<platform>.md` for the platforms in scope only.

**If none matches**, use the general rules alone and state in the report: "No platform rules were loaded."

## 3. Find

Read `references/anti-ai-detection-rules.md`. If the scope includes an interface, also read `references/design-principles.md`. Then:

1. Run the searches from the general rules and the platform rules.
2. Read the code behind each match, with its callers. Drop the matches that are correct in context.
3. Look for what searches cannot find: layers that only forward, helpers that already exist elsewhere, two patterns for one job. `references/codebase-search.md` says how to use a semantic search tool if one is connected. Otherwise follow the calls by hand from the entry points.
4. For an interface, run the app and look at it if you can, in the states and sizes that matter. If you cannot, say that the visual findings come from code only.

With subagents, give each one category or one folder, read-only. In Claude Code the plugin's `anti-ai-pattern-detector` agent does this. Without subagents, go through the categories one after another.

Record each finding with file and line, category, severity, evidence and proposed fix. Group findings that share a cause: three wrappers in one module are one problem with the module.

## 4. Classify

| Class | When | Action |
|---|---|---|
| **Auto-fix** | Behavior stays the same, and the change is easy to check | Fix |
| **Rule fix** | It is visible, but a project rule, an existing token or component, an accessibility requirement or an earlier decision gives the answer | Fix, and name the rule in the report |
| **Decision** | It is visible or hard to reverse, and nothing decides it | Do not change it. Ask at the end |
| **Leave** | It is intentional, or the fix costs more than the problem | List it briefly |

These are always decisions, even when the fix looks obvious:

- A new visual direction: palette, typeface, icon set, or the layout of a whole screen.
- Removing a feature, a flow, or an option that users can reach.
- Changes to a public API, stored data, a database schema, or authentication.
- Product claims, prices, quotes and legal text. Never invent the replacement.
- New dependencies, major upgrades, and moves to a different architecture or library.
- A secret found in the code. Report the location and kind, never the value. The owner must revoke it; removing the line is not enough.

A dry run stops here. Go to step 7.

## 5. Fix

Work in this order, so that later fixes rest on correct code: hidden errors and security, then dead code, then structure, then interface, then naming, comments and copy.

- Make small changes of one kind. Run the closest test or type check after each group.
- Change behavior and structure in separate steps. If a hidden error becomes visible, add a test that shows it first.
- Prefer deleting to adding. Reuse the project's helper, token or component; do not build a new one beside it.
- Match the surrounding style. Do not reformat lines you did not need to change.
- Never delete or weaken a test to get a pass. A test with no real assertion gets one, or is listed for removal with the reason.
- Before you delete something as unused, search for dynamic uses: strings, config, reflection, templates and other packages.
- For a new screen direction that the user has approved, use the `design` skill if it is installed. Otherwise work from `references/design-principles.md`.
- For longer prose, use the `humanize` skill if it is installed. Otherwise apply section 10 of the general rules, and keep every fact.

Run fixes in parallel only if no two touch the same file. Commit only if the user asked for commits.

## 6. Verify

1. Run the same build, type check, lint and tests as in step 1. Compare with the baseline.
2. Repeat the searches on the changed files. Confirm that each finding is gone and that no new one appeared.
3. Read the whole diff as a reviewer who did not write it. Revert anything you cannot justify in one sentence.
4. For interface changes, look at the result: default, hover, focus, disabled, loading, empty and error states; light and dark; small and large sizes. If you cannot run it, mark the change as not visually checked.

If a fix causes a failure you cannot explain, undo that fix only and report it. After two failed attempts at the same finding, stop and move it to decisions.

## 7. Report

```
# Makeover: <scope> (full | dry run)

Platform: <platform rules loaded, or "No platform rules were loaded.">
Checks before: <result>   Checks after: <result, or "not run (dry run)">

Found <n>: <n> auto-fixed, <n> fixed by rule, <n> need a decision, <n> left

## Changes
### <Category>
- path/file.ts:42 [High] <what was wrong> -> <what it is now> (<rule, if any>)

## Decisions needed
1. <question>. Options: <a>, <b>. I suggest <a> because <reason>.

## Left as is
- <finding>: <reason>

## Not checked
- <what, and why>
```

In a dry run, title the list "Planned changes" and use "would fix". Offer to run the full makeover next.

Record what should last, if the user agrees: a decision that settles a class of finding belongs in the project's rules file, so that the next run and the next contributor follow it. If `thinking-graph` is connected, also save it with `learn`.
