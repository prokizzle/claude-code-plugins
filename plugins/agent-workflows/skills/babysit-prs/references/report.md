# Final Report Format

```
Babysit sweep complete — N open PRs processed

🔴 Default branch red: 1
   main @ b47514f  Migration Lint — failed
                   https://github.com/OWNER/REPO/actions/runs/34630534815
                   Report only. Needs a revert or a forward-fix PR — not a sweep auto-action.

✅ Merged now: D
   #101  feat: add export endpoint (2 bot comments fixed last sweep) — merged (squash) @ 9f8e7d6

✅ Merge-ready (auto-merge enabled): M
   #103  fix: handle null user (CI fixed, coverage 91.2%) — auto-merge enabled (squash), waits for approval
   #106  docs: fix links — merge-ready, auto-merge disabled on repo
   #111  feat: export UI — merge-ready, waits for #101
   #114  fix: typo (fork) — merge-ready, needs an approval from a person with write access

🛠️ Refactored (scope expanded — review the structural change): R
   #104  fix: auth bug → expanded to split AuthService into AuthService + TokenStore (root cause)
         Commits: refactor: extract TokenStore (a1b2c3d) + fix: invalidate tokens on logout (e4f5g6h)
         Behavior-preservation: 47 existing tests pass + 3 new characterization tests added
   #107  CI failing → expanded to untangle circular import between core/ and utils/
         Commits: refactor: move shared types to types/ (h7i8j9k) + fix(ci): build now passes (l0m1n2o)

🔧 Updated, not yet ready: K
   #105  refactor: split auth module (3 CI checks still running; auto-merge turned off for the push)

🚫 Blocked: B
   #108  semantic merge conflict in src/api/handler.ts:42 (intent unclear, needs human)
   #110  needs product decision: feature flag rollout strategy
   #112  external blocker: STRIPE_TEST_KEY missing in CI secrets
   #113  worktree in use or left over: /tmp/pr-113-app.x7Qa2b (unpushed: a1b2c3d fix: retry)

Pushed: #104 #105 #107. If you have one of these branches locally, update it: git pull --rebase, or jj git fetch.
```

PRs in `🛠️ Refactored` are merged or get auto-merge like any other, once they pass the gate. Say which one happened, so the human can audit the structural change. The refactor flag persists in the report until a human acknowledges it (by approving, merging, or commenting on the PR).
