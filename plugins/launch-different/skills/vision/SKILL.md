---
name: vision
description: Use when a solo developer or small team wants to write down what their product is before launch, set up Launch Different in a repository, or change the product's mission or hard constraints. Also use when VISION.md is missing, unclear, or mixes the mission with details that change often. To check the market, use market-scan; to change who the product is for or what it offers, use pivot.
---

# Vision

Write or repair `VISION.md` and create `.launch-different/config.toml`. The other Launch Different
skills read both. Load `references/launch-different/state.md` before you write either file: it
has their formats and the north-star rule.

## 1. Read what exists

Read `VISION.md`, `.launch-different/config.toml`, `README`, `AGENTS.md` or `CLAUDE.md`, and any
landing page copy in the repository. Note what they already say about who the product is for,
the problem, and what makes it different.

## 2. Interview for the gaps

Ask only about what the files do not answer, a few questions at a time:

1. **Mission.** Who does it serve, and what changes for them?
2. **Hard constraints.** What must stay true through any pivot? For example, privacy, platform,
   price range, or a promise to users.
3. **Who it is for.** Be specific: a role and a situation, not "developers".
4. **The problem.** What do they do today instead, and what does it cost them?
5. **What makes it different.** Why choose this over the closest alternative? "Better" and "AI"
   are not answers; ask what it does that the alternative cannot.
6. **Launch.** The target launch date, if there is one.
7. **Watchlist.** Two to five competitors or close alternatives, and the category words people
   would search for.

If an answer is vague, say which part is vague and ask once more. If it stays vague, write it
down as given and mark it `(unclear)` so that `viability` can count it.

## 3. Write the files

- Write `VISION.md` in the format from the reference. Mission and hard constraints go inside the
  north-star block. Everything that may change goes under `# Tactical`.
- Create `.launch-different/config.toml` with the defaults from the reference, the launch date as
  both `original_target_date` and `target_date`, and the watchlist.
- If `VISION.md` already exists, change only the sections that need it, and show the diff.

## 4. Changing the north-star

Change the mission or hard constraints only when the owner asks for that change in so many words.
Show the old and new text and wait for a yes. Then add a `north-star` entry to
`.launch-different/decisions.md` with the reason.

A request to reposition, reprice, or change features is not a north-star change: send it to the
`pivot` skill. If `pivot` is not installed, make the change in the tactical section only.

## 5. Finish

Say which files you wrote, what is marked `(unclear)`, and the next step: run `market-scan`. If
it is not installed, say that a viability score needs a recent scan of public launches in the
category.
