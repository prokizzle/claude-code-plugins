# Launch Different state files

The launch-different skills keep their state in the product's own repository. Each skill reads
these files at the start and writes only the files it owns. Nothing runs in the background.

```text
VISION.md                     what the product is; the north-star part is frozen
.launch-different/
  config.toml                 thresholds, weights, launch dates, watchlist
  scans/YYYY-MM-DD.md         one market scan per run (market-scan writes)
  viability.jsonl             one score per line, oldest first (viability appends)
  decisions.md                pivots, date changes and overrides, newest first
```

| File | Written by | Read by |
|---|---|---|
| `VISION.md` north-star | the owner, or `vision` when the owner asks | all |
| `VISION.md` tactical | `vision`, `pivot` after approval | all |
| `config.toml` | `vision` creates it; `launch-gate` changes `target_date` after approval | all |
| `scans/` | `market-scan` | `viability`, `pivot` |
| `viability.jsonl` | `viability` | `pivot`, `launch-gate` |
| `decisions.md` | `pivot`, `launch-gate` | `pivot`, `launch-gate` |

If a file is missing, say which skill creates it. Do not create another skill's file.

## VISION.md

```markdown
<!-- north-star: change only by hand, or with the vision skill when the owner asks -->
# Mission
One or two sentences: who the product serves and the change it makes for them.

# Hard constraints
- Limits that hold through every pivot, such as "runs on-device" or "priced for one person".
<!-- /north-star -->

# Tactical

## Who it is for
## The problem
## What makes it different
## Current product surface
## Pricing
## Not doing
```

**The north-star rule.** Text between `<!-- north-star` and `<!-- /north-star -->` changes only
when the owner asks for that change in so many words. A skill that edits `VISION.md` compares the
north-star block before and after the edit. If it changed without that request, restore it and
say so. When the evidence says the mission itself is failing, say that plainly and stop. Do not
rewrite the mission to fit the evidence.

## config.toml

```toml
[thresholds]
pivot_below = 60            # under this score, pivot proposes changes
launch_at_or_above = 75     # launch-gate says ready only at or above this
pivot_cooldown_days = 7     # do not propose the same pivot size again sooner

[weights]                   # must add up to 1.0
differentiation = 0.4
velocity = 0.3
validation = 0.2
clone_risk = 0.1

[launch]
original_target_date = "2027-03-01"
target_date = "2027-03-01"
max_extension_weeks = 12    # beyond this, launch-gate asks the owner to decide

[watch]
categories = ["habit tracker", "journaling app"]
competitors = [
  { name = "Example", url = "https://example.com/changelog" },
]
```

If a value is missing, use the default shown here and say that you did.

## viability.jsonl

One JSON object per line, appended, never rewritten:

```json
{"date":"2026-12-28","score":62,"differentiation":55,"velocity":70,"validation":40,"clone_risk":65,"scan":"scans/2026-12-28.md"}
```

`velocity` and `clone_risk` are recorded as measured, where higher is worse. The score formula
turns them around.

## decisions.md

Newest entry first:

```markdown
## 2026-12-28 pivot | Reposition to fractional CTOs
- Size: 1 (reposition)
- Score before: 62 (scans/2026-12-28.md)
- Why: <one or two sentences, citing the signals>
- Changed: VISION.md "Who it is for", "What makes it different"
- Undo: restore those two sections from the previous commit
```

Other headings: `date change`, `override` (the owner launched or kept going against the gate),
`north-star` (the owner changed the mission), `rejected` (a proposal the owner declined, so it is
not proposed again inside the cooldown).
