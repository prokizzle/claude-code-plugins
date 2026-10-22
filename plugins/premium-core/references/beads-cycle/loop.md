# The Loop

Flow graph for `beads-cycle`. The step text in `SKILL.md` is authoritative; this graph is the map.

```dot
digraph beads_cycle {
    rankdir=TB;
    "0. Bootstrap (idempotent)" [shape=box];
    "0.1 Linear sync --pull" [shape=box];
    "0.2 Organize by epic" [shape=box];
    "0.3 Sentry intake" [shape=box];
    "0.4 Status" [shape=box];
    "0.5 Cycle plan" [shape=box];
    "1. Triage untriaged beads (beads-triage)" [shape=box];
    "2. PR health" [shape=box];
    "3. Advance in_progress" [shape=box];
    "4. Active epics" [shape=box];
    "5. Groom" [shape=box];
    "6. bd ready in cycle" [shape=box];
    "Actionable?" [shape=diamond];
    "Promote deferred/open (approval)" [shape=box];
    "Promotable?" [shape=diamond];
    "Cycle complete" [shape=box style=filled fillcolor=lightgreen];
    "7. Spec gate" [shape=diamond];
    "Write spec (approval)" [shape=box];
    "Flag needs-spec + defer" [shape=box];
    "8. Size gate" [shape=diamond];
    "Decompose: beads-plan (approval)" [shape=box];
    "9. Approval gate" [shape=box];
    "10. Execute: 1 bead, 1 branch, 1 PR" [shape=box];
    "11. Verify, sync; close if merged" [shape=box];
    "Hard stop: unclaim, tell user" [shape=box style=filled fillcolor=lightpink];

    "0. Bootstrap (idempotent)" -> "0.1 Linear sync --pull" -> "0.2 Organize by epic" -> "0.3 Sentry intake" -> "0.4 Status" -> "0.5 Cycle plan";
    "0.5 Cycle plan" -> "1. Triage untriaged beads (beads-triage)" -> "2. PR health" -> "3. Advance in_progress" -> "4. Active epics" -> "5. Groom" -> "6. bd ready in cycle";
    "6. bd ready in cycle" -> "Actionable?";
    "Actionable?" -> "7. Spec gate" [label="yes"];
    "Actionable?" -> "Promotable?" [label="no"];
    "Promotable?" -> "Promote deferred/open (approval)" [label="yes"];
    "Promote deferred/open (approval)" -> "6. bd ready in cycle";
    "Promotable?" -> "Cycle complete" [label="no"];
    "7. Spec gate" -> "8. Size gate" [label="ready"];
    "7. Spec gate" -> "Write spec (approval)" [label="incomplete"];
    "Write spec (approval)" -> "8. Size gate" [label="drafted"];
    "Write spec (approval)" -> "Flag needs-spec + defer" [label="needs decision"];
    "Flag needs-spec + defer" -> "6. bd ready in cycle";
    "8. Size gate" -> "9. Approval gate" [label="right-sized"];
    "8. Size gate" -> "Decompose: beads-plan (approval)" [label="too large"];
    "Decompose: beads-plan (approval)" -> "6. bd ready in cycle";
    "9. Approval gate" -> "10. Execute: 1 bead, 1 branch, 1 PR" -> "11. Verify, sync; close if merged";
    "11. Verify, sync; close if merged" -> "6. bd ready in cycle" [label="verified"];
    "11. Verify, sync; close if merged" -> "10. Execute: 1 bead, 1 branch, 1 PR" [label="1st failure"];
    "11. Verify, sync; close if merged" -> "Hard stop: unclaim, tell user" [label="2nd failure"];
}
```
