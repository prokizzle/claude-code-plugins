---
name: market-scan
description: Use when someone building a product wants to know what has launched or changed in their market recently, whether competitors shipped something that overlaps, or whether their category is getting crowded. Writes a dated scan with a citation for every signal. Use before scoring viability or proposing a pivot. Reads only public pages.
---

# Market scan

Find what launched or changed in the product's market in the last 30 days, and write it down
with citations. This skill reports. It does not score, propose pivots or edit `VISION.md`.

Load `references/launch-different/state.md` for the file layout and
`references/sources.md` for where to search and the rules for public sources.

## 1. Read the product

Read `VISION.md` and `.launch-different/config.toml`. If `VISION.md` is missing, use the
`vision` skill first. If it is not installed, ask the user for the category, who the product is
for, what makes it different, and two to five competitors.

## 2. Build the queries

From the vision and the watchlist, write:

- Category queries: the words a buyer would search for, from `[watch].categories`.
- Differentiator queries: the claim under "What makes it different", in plain words.
- Competitor checks: each competitor's changelog, blog or release notes.

Keep the window to the last 30 days, unless the user asks for another.

## 3. Search

Work through the source groups in `references/sources.md`. With subagents, give one source group
to each `signal-scout` agent, with the queries and a three-line summary of the vision. Without
subagents, do the groups one at a time.

You need a web search tool. If there is none, say so, and ask the user to paste links or
listings to work from. Never fill a scan from memory: a signal without a URL is not a signal.

## 4. Record each signal

For each product, release or discussion you keep:

| Field | What to write |
|---|---|
| What | Name and one line on what it is |
| Link | The URL you read |
| Date | When it launched or changed. If you cannot find a date, say "date unknown" |
| Overlap | `high`, `some` or `none`, compared with "What makes it different" |
| Traction | Evidence of success you saw: ratings, reviews, stars, upvotes, stated revenue or users. "None seen" is a valid answer |
| Pivot size | The pivot size this signal argues for, if any: 1 reposition, 2 repackage, 3 re-feature, 4 re-platform |

Drop signals that do not touch the product's category or its claim. Weigh traction over
novelty: ten launches with no users matter less than one competitor with paying customers.

## 5. Write the scan

Write `.launch-different/scans/YYYY-MM-DD.md` with today's date. If that file exists, add a
`-2` suffix rather than overwrite it.

```markdown
# Market scan YYYY-MM-DD

Window: <start> to <end>
Queries: <the queries you ran>
Sources searched: <groups and what each returned>
Sources that failed: <group: reason>, or "none"

## Summary
- Crowding: <how many launches overlap the claim, and whether that is rising>
- Closest threat: <name, link, why>
- Opening: <a need that the launches leave unmet, if the evidence shows one>

## Signals
<the table from step 4, most overlap first>
```

## 6. Report

In the conversation, give the summary and the three signals with the most overlap. Say what you
could not search. The next step is the `viability` skill. If it is not installed, say what the
scan suggests about how different the product still is, and mark that as a judgment, not a score.
