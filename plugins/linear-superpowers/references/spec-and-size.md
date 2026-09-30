# Spec & Size Authoring

Detail for `linear-cycle` Steps 7 and 8. CLI surface verified 2026-09-30.

### Step 7: Spec Check

Before executing, verify the issue is fully spec'd:

| Element | Required |
|---------|----------|
| Title | `[Type] description` format |
| Background | Non-empty — explains why the issue exists |
| Acceptance Criteria | 1+ specific, testable items |
| Priority | Set (not "No priority") |
| Labels | At least one |

**If incomplete, write the spec — do not reflexively skip.** Most underspec'd issues are
underspec'd because nobody sat down with the codebase for five minutes, not because the intent is
unknowable. Skipping them is what produces a Todo queue where nothing is actionable (Step 6).

**7a. Gather grounding.** Read what the issue is actually about before drafting:

```bash
linear-cli issues get <ID> --output json --compact --fields identifier,title,description,labels,project.name,priority --no-pager
linear-cli issues comment list <ID> --output json --compact --fields user.name,body --no-pager
linear-cli issues relations list <ID> --output json --compact --no-pager
```

Then ground it in the repo with whatever semantic search the harness exposes (Lumen, Socraticode, or auggie): which files this touches, what convention
already exists for this kind of change, what a comparable past issue did.

**7b. Draft the missing elements** with `linear-superpowers:brainstorming` when the shape is unclear,
or directly when it is not. Draft only what is missing:

| Missing | Draft |
|---|---|
| Title format | `[Type] description` from the existing title — never change the meaning |
| Background | Why this exists, grounded in the code or the comment thread. Cite the files. |
| Acceptance Criteria | 2-5 testable items, each one a thing you could write a test for |
| Priority | Propose from blast radius and what it blocks; the user confirms |
| Labels | From the labels the team already uses: `linear-cli labels list --team <TEAM_KEY>` |

**7c. Get approval, then write it.** The spec is a commitment about what "done" means, so the user
approves the draft before it lands. Show the diff — existing body, then proposed additions.

`--description` **replaces** the whole body. Read the current description first and write the merged
text, or the original gets destroyed:

```bash
linear-cli issues update <ID> --description "$(cat <<'EOF'
<original body, preserved verbatim>

## Background
<drafted>

## Acceptance Criteria
- [ ] <drafted>
EOF
)" --quiet --no-pager

linear-cli issues comment <ID> --body "Spec'd during cycle planning: added background + acceptance criteria, grounded in <files>. Drafted by agent, approved by <user>."
```

Then continue to Step 8 with the now-spec'd issue. No return to Step 6.

**Flag and skip only when the gap needs a decision you cannot make:**
- The acceptance criteria depend on a product or UX choice with no precedent in the codebase
- Two plausible readings of the issue lead to different implementations
- The user rejects the draft

Then, and only then:
1. `linear-cli issues update <ID> --labels needs-spec --state Backlog --quiet`
2. `linear-cli issues comment <ID> --body "Flagged during cycle — <element> needs a product decision: <the specific question>."`
3. Announce: *"ONE-42 needs a product decision on <question> — flagged, moved to backlog. Pulling next issue."*
4. Return to Step 6

The comment states the **question**, not just "missing acceptance criteria". A flag without the
question is what makes an issue sit in the backlog for three cycles.

---

### Step 8: Size Check

Assess whether the issue is right-sized (single branch, single PR, clear scope), and give it an
estimate if the team tracks them.

**8a. Does the team use estimates?** Read the setting rather than assuming — there is no CLI flag for
it:

```bash
linear-cli api query 'query($k:String!){teams(filter:{key:{eq:$k}}){nodes{key issueEstimationType issueEstimationAllowZero issueEstimationExtended defaultIssueEstimate}}}' -v k=<TEAM_KEY> --output json --compact
```

`issueEstimationType` tells you the scale and whether to bother at all:

| Value | Scale | Action |
|---|---|---|
| `notUsed` | — | Skip estimating entirely. Size check is qualitative only. |
| `exponential` | 1, 2, 4, 8, 16 | Estimate on that scale |
| `fibonacci` | 1, 2, 3, 5, 8 | Estimate on that scale |
| `linear` | 1, 2, 3, 4, 5 | Estimate on that scale |
| `tShirt` | XS–XL | Maps to 1, 2, 3, 5, 8 over the API |

`issueEstimationExtended` widens the top of the scale; `issueEstimationAllowZero` permits 0.
Cache this per cycle — it does not change mid-run.

**8b. Estimate what is missing.** For an issue with no estimate, size it from evidence, not vibes:
the files it touches (from Step 7a's search), whether it needs new tests, whether it crosses a module
boundary, and what comparable **completed** issues were estimated at:

```bash
linear-cli issues list --team <TEAM_KEY> --state Done --output json --compact --fields identifier,title,estimate --no-pager --limit 20
```

Anchor to those. An estimate that ignores what past work scored is noise, and it corrupts the
capacity figure Step 0.5b derives from velocity.

```bash
linear-cli issues update <ID> --estimate <N> --quiet --no-pager
```

State the reasoning in one line when you set it: *"ONE-42 estimated 3 — touches 2 files in one
module, needs one new test, comparable to ONE-31 (3)."*

**8c. Too large → decompose.** Over the top of the team's scale, or spanning more than one PR:
1. Invoke **`linear-superpowers:brainstorming`** to design the decomposition
2. Create sub-issues via **`linear-superpowers:linear-cowork`**
3. Set parent relationship: `linear-cli relations parent <SUB_ID> <PARENT_ID>` for each sub-issue
4. Estimate each sub-issue (8b). The parts should sum to roughly the parent's estimate — if they sum
   to far more, the parent was underestimated, which is worth saying out loud
5. Carry the parent's spec down: each sub-issue needs its own acceptance criteria, or Step 7 will
   just flag them all next pass
6. Update parent issue to reference sub-issues; move parent to Backlog
7. If a cycle is active, assign the sub-issues to it (Step 0.5d mutation) — otherwise the work
   silently leaves the cycle
8. Return to Step 6 — sub-issues are now in the queue

Decomposition is approval-bounded: it creates issues and changes what the cycle contains.

---
