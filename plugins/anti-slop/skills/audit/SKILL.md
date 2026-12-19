---
name: audit
description: Use when someone wants a read-only quality report on an app or codebase, covering accessibility, security, performance, structure, tests and copy, or just one of these areas. Changes no files. To have AI-generated tells found and fixed, use makeover instead. To judge or change how a screen looks, use design instead.
---

# Audit

Produce an evidence-based quality report. This skill reads and reports. It does not edit, format, install, commit or open issues.

If the user wants the problems fixed, use the `makeover` skill for generated-looking code and interfaces. If it is not installed, finish the report, then offer to fix the findings in priority order. If the user wants an opinion on the visual design, use the `design` skill. If it is not installed, say that this report does not judge visual direction.

## 1. Set the scope

Areas: `accessibility`, `security`, `performance`, `structure`, `tests`, `copy`. Audit the ones the user named, or all six.

Limit the paths if the user named a folder, a feature or a branch. In a large repository without a stated scope, sample: take the entry points, the most-changed files and the most important user flow. Say what you did not read.

Read the project's own rules first: `README`, `AGENTS.md`, `CLAUDE.md`, contribution notes and lint config. A choice that is documented there is not a finding, unless it is unsafe.

## 2. Detect the platform

| Platform | Signal |
|---|---|
| `expo` | `expo` or `react-native` in `package.json`. Check this first: these projects also contain React, and often iOS and Android folders |
| `web` | A web framework in `package.json`, HTML pages, or server templates |
| `android` | The Android Gradle plugin in a build file, or an `AndroidManifest.xml` |
| `ios` | Xcode target, `Project.swift`, `project.yml` or `Package.swift` that targets iPhone |
| `ipados` | The same, with iPad in the device family (`TARGETED_DEVICE_FAMILY` contains `2`). Load with `ios` |
| `macos`, `watchos`, `tvos` | The same, with a target for that system |

Load `references/platforms/<platform>.md` for the platforms in scope only. A repository can have several; match each file to its own folders.

**If none matches**, run the general rules and the checklist, and state in the report: "No platform rules were loaded."

## 3. Run the checks

1. Read `references/checklist.md` for the areas in scope.
2. Read `references/anti-ai-detection-rules.md` for the general searches and severity levels.
3. Run the searches, then read the code behind each match. A match alone is not a finding.
4. Run the project's own checks if they are read-only: type check, lint without its fix option, tests, dependency audit. Do not run commands that deploy, migrate, use production data or rewrite tracked files. If dependencies are missing, do not install them; mark the check "not checked".
5. Compare `git status --short` before and after. If a command changed a tracked file, say so in the report. Do not revert anything that was there before.

With subagents, give one area to each and have them return findings with evidence. Without them, do the areas one at a time. Either way, confirm each critical and high finding yourself.

## 4. Grade

- Use the severity levels in the general rules.
- Report one cause once, with its locations. Twenty copies of one mistake are one finding.
- Separate what you saw from what you infer. Mark anything uncertain as unconfirmed.
- Do not pad. An area with no findings is a useful result.
- Give no overall score. It hides the one critical problem among many passes.

An area's status is **fail** if it has a critical or high finding, **warning** if it has only lower ones, **pass** if the checks ran and found nothing, and **not checked** otherwise.

## 5. Report

Reply in the conversation. Write a file only if the user asks for one.

```
# Audit: <project or scope>

Platform: <platform rules loaded, or "No platform rules were loaded.">
Read: <folders or files>   Not read: <what was left out>
Commands run: <command: result>

| Area | Status | Findings |
|---|---|---|
| Accessibility | warning | 2 medium |

## Findings

### 1. [High] <what is wrong>
- Where: path/to/file.ts:42 (and 3 more)
- Evidence: <what the code does, or command output>
- Effect: <who is affected, and when>
- Suggested fix: <one or two sentences>

## Not checked
- <check>: <reason>

## Fix first
1. <the finding to start with, and why>
```

Sort findings by severity, then by how many users they affect. Never print a secret: give its location and kind, and advise replacing it.
