---
name: pivot
description: Use when a product under construction looks too similar to what is already shipping, its viability score is low, a competitor launched the same idea, or the builder asks how to reposition, reprice or change features to stand out before launch. Proposes ranked changes with their cost and changes nothing until the owner chooses. Never changes the product's mission on its own.
---

# Pivot

Propose changes that would make the product more distinctive, rank them, and apply only the one
the owner chooses. Keeping the current course is a valid answer.

Load `references/launch-different/state.md` for the file layout and the north-star rule, and
`references/pivot-sizes.md` for the four sizes and their costs.

## 1. Read the position

Read `VISION.md`, the newest scan, the last two lines of `viability.jsonl` and
`.launch-different/decisions.md`. If there is no score, use the `viability` skill first. If it is
not installed, work from the scan and say that the proposals are not measured against a score.

If the score is at or above `pivot_below` and the user did not ask for options, say that the
product is distinctive enough for now, name the weakest part of the score, and stop.

## 2. Find candidates

Start from the biggest drag on the score and the scan's "Opening". For each pivot size that fits,
write one or two candidates. Skip a size if:

- a pivot of that size was made or rejected within `pivot_cooldown_days` (see `decisions.md`),
  unless the user asks for it;
- it would break a hard constraint or the mission. Note it instead, under "Needs a north-star
  change".

For each candidate write:

| Field | What to write |
|---|---|
| Change | What would be different, in one or two sentences |
| Why | The signals that support it, by name and link |
| Moves | Which part of the score it should raise, and a rough estimate in points |
| Cost | Time, and what has to change: copy, pricing, which features or modules |
| Undo | How to reverse it, and whether anything is hard to reverse (a public price, a store listing) |
| Launch date | How many weeks it adds, if any |

## 3. Rank and present

Rank by expected points gained per week of cost. Put "keep the current course" in the list too,
with what it risks. Present the top three and wait for the owner to choose. Do not edit anything
yet.

If the evidence says the mission itself is failing, say so in a separate section, "Needs a
north-star change", with the signals. Do not write new mission text. The owner changes the
mission by hand, or with the `vision` skill.

## 4. Apply the chosen pivot

- **Size 1 or 2 (reposition, repackage):** edit the sections under `# Tactical` in `VISION.md`.
  List the other edits it implies, such as landing page copy, store text or pricing config, and
  offer to make them.
- **Size 3 or 4 (re-feature, re-platform):** update `# Tactical`, then write a plan: the features
  or modules affected, the steps in order, and what to delete. Do not change code in this skill.

Before saving `VISION.md`, compare the north-star block with the version you read. If it changed,
restore it.

## 5. Record

Add an entry to `.launch-different/decisions.md`, newest first, in the format from the state
reference. Record the proposals the owner declined under a `rejected` entry, so they are not
proposed again inside the cooldown.

Next step: after the change is made, run `market-scan` and `viability` again to see whether the
score moved. If they are not installed, say what to check by hand.
