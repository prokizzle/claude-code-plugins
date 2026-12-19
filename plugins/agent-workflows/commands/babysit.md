---
description: Keep one or more PRs merge-ready by triaging comments, resolving conflicts, fixing CI, and merging or enabling GitHub auto-merge in a loop. Pass PR numbers or "open" for all open PRs.
---

# Babysit PRs

Invoke the **babysit-prs** skill with these arguments: $ARGUMENTS

The skill loops over each PR, addresses comments, resolves conflicts, fixes CI, closes coverage gaps enforced by CI, and runs `gh pr merge --auto` once the PR passes the merge gate. That merges the PR at once when GitHub already allows it, and enables auto-merge otherwise.

It does not merge or arm, and reports why, when:
- a person asked to wait in a comment or review, such as "don't merge yet". If auto-merge was on, it turns it off.
- the PR's base is the branch of another open PR ("waits for #N")
- the PR comes from a fork, or its author has no write access, and no person with write access approved the current commit

It force-pushes rebased PR branches with a lease, but never a base, default or protected branch, or a branch that other open PRs are based on. Each PR is handled in a temporary git worktree, so the user's checkout and branches do not change. It installs, builds and tests each PR's code on this machine, including PRs from forks: pass PR numbers to leave those out.

It also checks the default branch's own push runs once per sweep and reports a red `main` — that failure lands after its PR closes, so nothing keyed on an open PR can see it. Reported, never auto-fixed.

Use with `/loop` for continuous monitoring:
```
/loop 15m /agent-workflows:babysit $ARGUMENTS
```

If no argument is given, run the skill's default sweep over every open PR. Do NOT ask which
PRs to monitor — the sweep also reports a red default branch, and the case where that matters
most is a repo with **no** open PRs, which is exactly the case an argument prompt would never
reach.
