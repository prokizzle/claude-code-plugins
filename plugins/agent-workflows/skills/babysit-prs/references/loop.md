# Running the Sweep on a Loop

For continuous autonomous monitoring:
```
/loop 15m /agent-workflows:babysit
```

The loop fires the skill every 15 minutes. Each invocation does one full sweep over all open PRs. Blocked PRs stay in the report until a human resolves the blocker — the sweep won't retry blocked work until the underlying state changes (e.g., new push, new comment).

**15 minutes is the floor, not a default to tune downward.** A CI run takes minutes; a sweep fired
faster than CI completes re-reads the same pending state and pays a full sweep to learn nothing. If
the loop keeps reporting "checks still running", the interval is too short — raise it to 30m.

In dynamic mode (`/loop` with no interval), schedule the next wake at **1200s or more**. A sweep is a
fallback heartbeat, not a poller: pushes and new comments arrive on their own schedule and nothing
is lost by seeing them one cycle later.

Restricting to specific PRs narrows the sweep, but does not license a faster cadence:
```
/loop 15m /agent-workflows:babysit 123 456
```

Without the `agent-workflows` plugin there is no `babysit` command: use `/loop 15m /babysit-prs`. In an
agent without `/loop`, run this skill from that agent's scheduler or from cron, or invoke it again by
hand. The state file carries over between runs either way, and the 15-minute floor still applies.
