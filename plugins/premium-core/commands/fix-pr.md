---
description: Fix all issues on a PR — comments, conflicts, CI failures, SonarQube quality gate, and coverage gaps. Pass a PR number, or "open" for all open PRs.
---

# Fix PR

Invoke the **pr-fix-all** skill with these arguments: $ARGUMENTS

The skill will triage every failing check, fix what it can autonomously (typos, lint, type errors, simple CI failures, SonarQube blockers/criticals), present a coverage plan for any coverage gate gaps, and leave a structured summary comment on the PR when done.

If no argument is given, ask the user which PR number to fix.
