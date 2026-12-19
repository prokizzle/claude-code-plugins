---
description: Keep one or more PRs merge-ready by triaging comments, resolving conflicts, fixing CI, and arming GitHub auto-merge in a loop. Pass PR numbers or "open" for all open PRs.
---

# Babysit PRs

Invoke the **babysit-prs** skill with these arguments: $ARGUMENTS

The skill loops over each PR, addresses comments, resolves conflicts, fixes CI, closes coverage gaps enforced by CI, and arms GitHub auto-merge once the PR is merge-ready.

It also checks the default branch's own push runs once per sweep and reports a red `main` — that failure lands after its PR closes, so nothing keyed on an open PR can see it. Reported, never auto-fixed.

Use with `/loop` for continuous monitoring:
```
/loop 15m /agent-workflows:babysit $ARGUMENTS
```

If no argument is given, run the skill's default sweep over every open PR. Do NOT ask which
PRs to monitor — the sweep also reports a red default branch, and the case where that matters
most is a repo with **no** open PRs, which is exactly the case an argument prompt would never
reach.
