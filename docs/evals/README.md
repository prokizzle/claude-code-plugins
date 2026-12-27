# Evals

Do these skills make an agent's work better? Each case runs five times with the plugin and five times without it. A score is the share of checks that a reply passed, from 0 to 1.

**Short answer, 2026-12-25:** when the prompt asked for the skill, two of six cases improved and four did not change. When the prompt did not name a skill, Claude used one in only one of the six cases, and nothing improved. The plugins raised the cost in every case.

## When the prompt asks for the skill

Each prompt starts with "Use the <name> skill for this." The main README also tells you to name the skill.

| Case | With | Without | Difference | Skill used | Cost |
|---|---|---|---|---|---|
| `pr-fix-all-bot-reviews` | 1.00 | 0.67 | +0.33 | 5/5 | 2.68x |
| `pr-fix-all-triage` | 1.00 | 1.00 | 0.00 | 5/5 | 1.47x |
| `reasoning-decide` | 1.00 | 0.80 | +0.20 | 5/5 | 1.70x |
| `reasoning-diagnose` | 1.00 | 1.00 | 0.00 | 5/5 | 1.60x |
| `audit-clean-code` | 1.00 | 1.00 | 0.00 | 5/5 | 1.44x |
| `audit-seeded-defects` | 1.00 | 1.00 | 0.00 | 5/5 | 1.68x |

- **`pr-fix-all-bot-reviews`**: without the skill, all five replies would dismiss every old "changes requested" review by a bot, even if that bot approved later. With it, none would.
- **`reasoning-decide`**: without the skill, some replies did not say what would change the decision later.

## When the prompt does not name a skill

| Case | With | Without | Difference | Skill used | Cost |
|---|---|---|---|---|---|
| `pr-fix-all-bot-reviews` | 0.67 | 0.67 | 0.00 | 0/5 | 1.23x |
| `pr-fix-all-triage` | 1.00 | 1.00 | 0.00 | 0/5 | 1.13x |
| `reasoning-decide` | 0.73 | 0.80 | -0.07 | 0/5 | 1.06x |
| `reasoning-diagnose` | 1.00 | 1.00 | 0.00 | 0/5 | 1.22x |
| `audit-clean-code` | 1.00 | 1.00 | 0.00 | 0/5 | 1.10x |
| `audit-seeded-defects` | 1.00 | 1.00 | 0.00 | 5/5 | 1.53x |

This is a loss. The skill descriptions do not make Claude choose the skill for these prompts, and an installed plugin costs something even when it is not used. The -0.07 is one failed check in five runs, which is within the noise.

## How far to trust this

- **Four cases are too easy.** The model alone already scores 1.00, so they can show harm but not help. They need harder versions.
- **Five runs are few.** A difference of one check in one run means nothing.
- **I wrote the skills, the cases and the checks.** The check that `pr-fix-all-bot-reviews` gains on comes from a rule in that skill.
- **One model.** Claude Sonnet 5.6 answered and judged, in Claude Code 2.1.358.
- **The skills changed a little afterwards.** These runs used the skills as they were in version 1.0.0, before pull request #3 changed how the `reasoning` and `pr-fix-all` skills search a codebase. They were not repeated.
- **`pr-fix-all` was tested in parts.** The cases have no network, so nothing here shows that it can take a real pull request to green. `babysit-prs` was not tested.
- **One case was run again.** The first prompt of `audit-clean-code` contained the word "audit". The numbers above are from the new prompt. The scores were the same.
- **An earlier run is not counted.** Its judge failed correct replies: see [the failure entry](../failures/eval-judge-misread.md). I changed the wording of the checks and the judge after reading those replies, before the runs above.

## Run them

This uses your account. Both variants together cost about $15 by Claude Code's estimate. Each case also runs its `fixture.sh` on your machine.

```bash
node scripts/run-evals.mjs --out /tmp/evals
node scripts/run-evals.mjs --named --out /tmp/evals-named
node scripts/eval-summary.mjs --gate /tmp/evals-named/*.json
```

`claude plugin eval --threshold` checks only the score with the plugin, so a plugin that makes replies worse can still pass. `--gate` checks the difference instead. It fails when a case drops by more than 0.1, when the mean does not improve, when a run ended with an error, or when results are missing. On these results it passes for named prompts and fails for the others.

The numbers for each check are in [`results/`](results).
