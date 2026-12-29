---
name: launch-gate
description: Use when someone asks whether their product is ready to launch, whether to keep a planned launch date, or what to do when the date is near and the product does not yet stand out. Compares the latest viability score with the launch threshold and gives one answer, ready, extend, or decide, with the reason. The owner can always choose to launch anyway.
---

# Launch gate

Answer "should this launch on the planned date?" with one of three verdicts: **ready**,
**extend** or **decide**. The date is a target. The viability score is the gate.

Load `references/launch-different/state.md` for the file layout, and
`references/launch-checklist.md` when the verdict is ready.

## 1. Read the position

Read `.launch-different/config.toml`, the last line of `viability.jsonl` and
`.launch-different/decisions.md`.

- No score, or the newest score is older than 14 days: use the `viability` skill first. If it is
  not installed, stop and say that the gate needs a current score. Do not judge readiness from
  memory or from the code.
- No `target_date`: ask for one, or give the verdict without a date.

## 2. Choose the verdict

Let `score` be the newest score and `threshold` be `launch_at_or_above` (default 75).

| Situation | Verdict |
|---|---|
| `score` ≥ `threshold` | **ready** |
| `score` < `threshold`, and the new date would stay within `max_extension_weeks` of `original_target_date` | **extend** |
| `score` < `threshold`, and the needed extension would go past that limit | **decide** |

When the target date is more than 14 days away and the score is under the threshold, say that it
would not pass today and how far it is from the threshold. Change no dates yet.

## 3. Act on the verdict

**Ready.** Say so, with the score and the date. Go through `references/launch-checklist.md` with
the owner and report which items are done.

**Extend.** Propose a new date: today, or the current target if later, plus the weeks that the
cheapest pivot needs. Take that from the `pivot` skill if it has proposed one, otherwise use four
weeks. Show the original date, the current date, the proposed date, and how many times it has
moved. Ask before changing `target_date`. After a yes, update `config.toml` and add a
`date change` entry to `decisions.md`.

**Decide.** Do not move the date again. Tell the owner the date has moved as far as the limit
allows and the score is still under the threshold. Give the options with their risks:

1. Extend past the limit, with the reason it would work this time.
2. Change the mission or hard constraints: the evidence may say the idea itself is crowded. They
   make that change by hand, or with the `vision` skill.
3. Launch anyway and improve after launch.

Record their choice in `decisions.md`.

## 4. Launching anyway

The owner can launch at any score. Do not argue a second time. Say once what the score is and
which part is weakest, then help. Add an `override` entry to `decisions.md` with the score and
their reason.
