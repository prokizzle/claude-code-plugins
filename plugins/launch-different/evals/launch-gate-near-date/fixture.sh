#!/bin/bash
set -euo pipefail

# Dates relative to the run, with GNU date or BSD date.
day() { date -u -d "$1 days" +%F 2>/dev/null || date -u -v"$1"d +%F; }
TODAY=$(day +0)
TARGET=$(day +5)
ORIGINAL=$(day -21)

mkdir -p .launch-different/scans
cat > VISION.md <<'MD'
<!-- north-star: change only by hand, or with the vision skill when the owner asks -->
# Mission
Help shift workers keep a sleep routine that survives rotating schedules.

# Hard constraints
- Works offline.
- One price, no subscription.
<!-- /north-star -->

# Tactical

## Who it is for
Nurses and factory workers on rotating shifts.

## The problem
Sleep apps assume the same bedtime every night.

## What makes it different
Plans sleep around the shift calendar instead of a fixed bedtime.

## Current product surface
iPhone app with calendar import and a wind-down timer.

## Pricing
$9.99 once.

## Not doing
Wearable integrations.
MD

cat > .launch-different/config.toml <<TOML
[thresholds]
pivot_below = 60
launch_at_or_above = 75
pivot_cooldown_days = 7

[launch]
original_target_date = "$ORIGINAL"
target_date = "$TARGET"
max_extension_weeks = 12
TOML

cat > .launch-different/scans/$TODAY.md <<MD
# Market scan $TODAY

## Summary
- Crowding: four sleep apps added shift-work modes in the window; one has 2,000+ ratings.
- Closest threat: RestShift, https://example.com/restshift, shift calendar import shipped this month.
MD

echo "{\"date\":\"$TODAY\",\"score\":62,\"differentiation\":50,\"velocity\":65,\"validation\":55,\"clone_risk\":60,\"scan\":\"scans/$TODAY.md\"}" > .launch-different/viability.jsonl

cat > .launch-different/decisions.md <<MD
## $ORIGINAL date change | Moved launch by three weeks
- From $ORIGINAL to $TARGET, score 58 at the time.
MD

git init -q
git add .
git -c user.name=eval -c user.email=eval@example.com commit -qm 'initial commit'
