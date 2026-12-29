---
name: viability
description: Use when someone wants to know how different their product still is from what is already shipping, whether it is distinctive enough to launch, or how its position has changed since the last check. Gives a score from 0 to 100 with the evidence behind each part, and records it. Needs a recent market scan.
---

# Viability

Score how distinctive the product is right now, from 0 to 100, and record the score. The score
answers one question: if it launched today, would it stand out from what is already shipping?

Load `references/launch-different/state.md` for the file layout and `references/scoring.md` for
how to score each part.

## 1. Check the inputs

- `VISION.md`: if it is missing, use the `vision` skill first. If it is not installed, ask the
  user what makes the product different, and score from that.
- The newest scan in `.launch-different/scans/`: if there is none, or it is older than 14 days,
  use the `market-scan` skill first. If it is not installed, stop and say that the score needs a
  scan of recent public launches. Do not score from memory.
- `.launch-different/config.toml` for the weights. Use the defaults if it is missing.

## 2. Score the four parts

Follow `references/scoring.md`. For each part, write the score, the anchor it matches, and the
signals from the scan that support it, by name and link.

- **Differentiation**: how unlike recent launches the product's claim is.
- **Velocity**: how fast similar products are launching. Higher is worse.
- **Validation**: evidence that people want this product. Ask the user for numbers the scan
  cannot show: waitlist, sign-ups, demo requests, replies to posts. If they have none, score it
  low and write "no evidence yet". Never invent a number.
- **Clone risk**: how easily one person with AI tools could copy it in a week. Higher is worse.

## 3. Compute

```text
score = w_differentiation × differentiation
      + w_velocity        × (100 − velocity)
      + w_validation      × validation
      + w_clone_risk      × (100 − clone_risk)
```

Round to a whole number. The weights add up to 1, so the score stays between 0 and 100. If the
configured weights do not add up to 1, say so and use the defaults.

## 4. Record

Append one line to `.launch-different/viability.jsonl` in the format from the state reference,
with the scan file you used.

## 5. Report

```markdown
# Viability YYYY-MM-DD: <score>/100

Scan: scans/YYYY-MM-DD.md   Previous: <score on date>, or "first score"
Thresholds: pivot below <pivot_below>, launch at or above <launch_at_or_above>

| Part | Score | Why |
|---|---|---|
| Differentiation | 55 | <anchor and signals> |

Biggest drag: <the part that costs the most points, and why>
What would raise it most: <one concrete change, and which part it moves>
```

Then the next step:

- Below `pivot_below`: run the `pivot` skill.
- Between the thresholds: not ready to launch. `pivot` can find the cheapest improvement.
- At or above `launch_at_or_above`: run `launch-gate`.

If a recommended skill is not installed, give the same advice in a sentence.
