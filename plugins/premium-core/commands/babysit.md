---
description: Keep one or more PRs merge-ready by triaging comments, resolving conflicts, fixing CI, and arming GitHub auto-merge in a loop. Pass PR numbers or "open" for all open PRs.
---

# Babysit PRs

Invoke the **babysit-prs** skill with these arguments: $ARGUMENTS

The skill loops over each PR, addresses comments, resolves conflicts, fixes CI, closes coverage gaps enforced by CI, and arms GitHub auto-merge once the PR is merge-ready.

Use with `/loop` for continuous monitoring:
```
/loop 5m /premium-core:babysit $ARGUMENTS
```

If no argument is given, ask the user which PR(s) to monitor.
