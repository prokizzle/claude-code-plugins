# Final Report Format

```
Babysit sweep complete — N open PRs processed

🔴 Default branch red: 1
   main @ b47514f  Migration Lint — failed
                   https://github.com/OWNER/REPO/actions/runs/34630534815
                   Report only. Needs a revert or a forward-fix PR — not a sweep auto-action.

✅ Merge-ready (auto-merge armed): M
   #101  feat: add export endpoint (auto-rebased, 2 bot comments fixed) — auto-merge armed (squash)
   #103  fix: handle null user (CI fixed, coverage 91.2%) — auto-merge armed (squash)

🛠️ Refactored (scope expanded — review the structural change): R
   #104  fix: auth bug → expanded to split AuthService into AuthService + TokenStore (root cause)
         Commits: refactor: extract TokenStore (a1b2c3d) + fix: invalidate tokens on logout (e4f5g6h)
         Behavior-preservation: 47 existing tests pass + 3 new characterization tests added
   #107  CI failing → expanded to untangle circular import between core/ and utils/
         Commits: refactor: move shared types to types/ (h7i8j9k) + fix(ci): build now passes (l0m1n2o)

🔧 Updated, not yet ready: K
   #105  refactor: split auth module (3 CI checks still running)

🚫 Blocked: B
   #108  semantic merge conflict in src/api/handler.ts:42 (intent unclear, needs human)
   #110  needs product decision: feature flag rollout strategy
   #112  external blocker: STRIPE_TEST_KEY missing in CI secrets
```

PRs in `🛠️ Refactored` also have auto-merge armed, but they appear here so the human can audit the structural change before it lands. The refactor flag persists in the report until a human acknowledges it (by approving, merging, or commenting on the PR).
