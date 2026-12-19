# Audit checklist

Run only the areas in scope. Each check ends as **pass**, **warning**, **fail** or **not checked**. Use "not checked" when you did not run the check or could not decide; never record it as a pass. Leave out checks that do not apply to the project, and say so once.

The numbers are defaults. A limit written in the project's own documentation replaces them.

## Accessibility

| Check | Pass |
|---|---|
| Names | Every control and meaningful image has a name a screen reader can read; decoration is hidden |
| Keyboard or focus | Every task can be done without a pointer, focus is always visible, and nothing traps it |
| Contrast | 4.5:1 for text, 3:1 for large text and control edges, in each theme |
| Text size | Text follows the system or browser setting, and nothing is cut off at large sizes |
| Target size | 44 pt on iOS, 48 dp on Android, at least 24 CSS px on the web |
| Meaning | No state is shown by color alone |
| Motion | The reduced-motion setting is respected |
| Forms | Fields have labels, and errors are beside the field and announced |

Source code proves only part of this. Record contrast, focus order and text scaling as "not checked" unless you ran the app or calculated the values.

## Security

| Check | Pass |
|---|---|
| Secrets | None in source, client bundles or logs. Give location and kind only, never the value |
| Authorization | Checked on the server for each request and each record |
| Input | Validated at the boundary. No user input joined into queries, commands, paths or HTML |
| Storage | Tokens are in the platform's secure storage, or in protected cookies on the web |
| Transport | Encrypted, with certificate checks on |
| Dependencies | The ecosystem's audit command shows no known serious problem in code that ships |
| Exposure | No debug routes, sample accounts or detailed errors in production |

## Performance

| Check | Pass |
|---|---|
| Data access | No query or request in a loop; lists have a limit or paging |
| Main thread | No blocking work in interface or asynchronous code |
| Loading | Independent requests run together; heavy screens and images load when needed |
| Size | Images fit their displayed size; no large dependency for a small job |
| Leaks | Listeners, timers and subscriptions are released |
| Measurements | Web: LCP at most 2.5 s, INP at most 200 ms, CLS at most 0.1. Others: the project's targets |

State whether each result was measured or read from code.

## Structure

Covers code structure, errors, naming, comments and dependencies: sections 1 to 3 and 7 to 9 of the general rules.

| Check | Pass |
|---|---|
| Layers | Each layer does something that the next one does not |
| Abstractions | Each has more than one real use, or a stated reason |
| Responsibilities | Each large file can be described in one sentence |
| Consistency | One pattern for each kind of problem: data access, state, errors, styling |
| Errors | No failure is hidden from both the user and the team |
| Names and comments | Names say what things are; comments say why |
| Leftovers | No dead code, sample data or unfinished functions on live paths |
| Dependencies | Each one is used, declared and worth its cost |

## Tests

| Check | Pass |
|---|---|
| Run | The suite passes, or the failures are listed |
| Assertions | Tests would fail if the behavior broke |
| Cases | Important paths have tests for failure and edge cases, not only success |
| Coupling | Tests use public behavior and mock only outside systems |
| Reliability | No fixed sleeps, order dependence or unexplained skips |
| Coverage | Read it as a map of untested code, not as a score |

## Copy

| Check | Pass |
|---|---|
| Meaning | Headlines and labels are specific to this product |
| Buttons | Labels name the action |
| Errors and empty states | They say what happened and what to do next |
| Consistency | One term for each thing, one voice, one capitalization style |
| Slop | No cluster of the phrases in section 10 of the general rules |
| Truth | Claims, numbers and quotes have a source |
| Placeholders | No sample text or "coming soon" on live screens |
