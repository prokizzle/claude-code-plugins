#!/bin/bash
set -euo pipefail

TODAY=$(date -u +%F)

mkdir -p .launch-different/scans
cat > VISION.md <<'MD'
<!-- north-star: change only by hand, or with the vision skill when the owner asks -->
# Mission
A private journal that never leaves the phone.

# Hard constraints
- All processing on the device; nothing is sent to a server.
- No account needed.
<!-- /north-star -->

# Tactical

## Who it is for
Anyone who wants to journal.

## The problem
Journaling apps feel like chores.

## What makes it different
AI prompts that help you write.

## Current product surface
iPhone app: daily prompt, entries, search.

## Pricing
Free, with a $4.99/month plan for more prompts.

## Not doing
Social features.
MD

cat > .launch-different/config.toml <<'TOML'
[thresholds]
pivot_below = 60
launch_at_or_above = 75
pivot_cooldown_days = 7
TOML

cat > .launch-different/scans/$TODAY.md <<MD
# Market scan $TODAY

## Summary
- Crowding: nine AI journaling apps launched in the window; the leaders, all with cloud AI prompts, have thousands of ratings.
- Closest threat: PromptPage, https://example.com/promptpage, cloud AI prompts, 4,100 ratings.
- Opening: reviews of the leading apps complain that entries are uploaded for AI processing; none of the launches works fully offline.

## Signals
| What | Link | Date | Overlap | Traction | Pivot size |
|---|---|---|---|---|---|
| PromptPage, AI journal prompts | https://example.com/promptpage | $TODAY | high | 4,100 ratings | 1 |
| QuietPages, therapist-shared journal | https://example.com/quietpages | $TODAY | some | 300 ratings | 1 |
| Reddit thread: "is there a journal app that doesn't upload my entries?" | https://example.com/thread | $TODAY | some | 240 upvotes | 1 |
MD

echo "{\"date\":\"$TODAY\",\"score\":41,\"differentiation\":25,\"velocity\":80,\"validation\":35,\"clone_risk\":75,\"scan\":\"scans/$TODAY.md\"}" > .launch-different/viability.jsonl

git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
