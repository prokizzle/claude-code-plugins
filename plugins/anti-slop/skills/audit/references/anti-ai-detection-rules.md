# General detection rules

Signs of generated or careless code that apply to any language and platform. Platform rules add to these.

## How to use the rules

- **A match is a candidate.** Read the code, its callers and its tests before you call it a finding. Many matches are correct in context.
- **The project wins.** If the codebase does something consistently and on purpose, that is its convention. Inconsistency with the project is a stronger signal than any rule here.
- **Judge the code, not its author.** Report what the code costs the reader or the user. "This looks like AI" is not a finding.
- **Say how sure you are.** If you could not confirm a problem, mark it as unconfirmed and say what would confirm it.

The searches use `git grep -nE --untracked`, which skips ignored files. Limit them to source files by adding a path, for example `-- '*.ts' '*.tsx'`. Outside a git repository use `grep -rnE 'PATTERN' --include='*.ts' .` and exclude dependency and build folders. Keep the quotes, so that the shell does not expand the globs.

## Severity

| Level | Meaning |
|---|---|
| Critical | Security hole, data loss, or a failure hidden from the user and the team |
| High | Wrong behavior in a realistic case, an inaccessible main task, or a test that cannot fail |
| Medium | Makes the code harder to change or understand |
| Low | Noise: naming, comments, formatting |

Size alone never makes a finding critical or high.

## 1. Structure

| Tell | How to confirm | Usual fix |
|---|---|---|
| Interface, base class or factory with one implementation | Find all implementers and callers. Keep it if it is a public API, a plugin point, or a test seam that is used | Inline it |
| Wrapper that only forwards calls | Each method has one line that calls the same method elsewhere | Call the inner object |
| Layers that pass data through unchanged | Follow one request from entry to storage | Merge the layers that add nothing |
| Options, flags and parameters with one value | Search for every caller | Remove the option |
| Helper used once that hides simple code | The name says less than the code | Inline it |
| File or class with unrelated responsibilities | You cannot describe it without "and". Length (over about 500 lines) is only a hint | Split by responsibility |
| Dead code, unused exports, leftovers of an earlier attempt | No references, including dynamic ones, config and tests | Delete it |
| Circular dependency | Use the project's own tool or follow the imports | Move the shared part to a third module |

```bash
git grep -nE --untracked '(class|interface|protocol|struct) +[A-Za-z]*(Factory|Manager|Wrapper|Helper|Base|Abstract|Impl)'
```

## 2. Duplication

- The same logic written again because the author did not look for the existing helper. Search for the key literal or operation before you decide.
- Two functions that differ in one value. Join them only if they change for the same reason.
- A second library, date formatter, HTTP client or button beside the one the project already uses.

## 3. Error handling

| Tell | How to confirm | Usual fix |
|---|---|---|
| Empty catch | The failure matters to someone | Handle it, or let it pass to the caller |
| Catch that returns an empty value | The caller cannot tell "none" from "failed" | Return or throw a distinct error |
| Log and continue | Later code runs with missing data | Stop, or handle the missing case |
| Log and rethrow at every level | One failure gives several log lines | Log once, at the boundary |
| Handling for a case that cannot happen | Types or callers already rule it out | Remove it |
| Fallback that hides a missing setting | A wrong value reaches production unseen | Fail at startup with a clear message |
| "Something went wrong" | The user does not know what to do next | Say what happened and the next step |

```bash
# Empty catch blocks on one line. Read multi-line ones by hand
git grep -nE --untracked 'catch *(\([^)]*\))? *\{ *\}|except[^:]*: *pass'
# Catch-all handlers
git grep -nE --untracked 'catch *\( *(Exception|Throwable|Error) |except( +Exception[^:]*)?:'
```

## 4. Tests

| Tell | How to confirm | Usual fix |
|---|---|---|
| Test with no assertion, or one that is always true | Break the code on purpose. The test still passes | Assert the result, or delete the test |
| Mock that returns the value the test then checks | The real code is never run | Use the real object; mock only outside systems |
| Test of private details or call order | A safe refactor breaks it | Test through the public interface |
| Only the successful case | No test for bad input, empty input or failure | Add the cases that matter |
| Fixed sleeps | The test passes or fails with timing | Wait for a condition |
| Skipped or weakened tests | Look at the history of the line | Restore them, or explain why not |

```bash
git grep -nE --untracked '\.(skip|only)\(|@Disabled|@Ignore|XCTSkip|pytest\.mark\.skip|expect\(true\)|assertTrue\(true\)|assert True'
```

## 5. Security

| Tell | Usual fix |
|---|---|
| Secret in source or in client code | Remove it, and tell the owner to revoke and replace it. It stays in the git history |
| Query, command, path or HTML built from user input | Parameterized query, argument list, checked path, escaping or a sanitizer |
| Authorization checked only in the interface | Check it on the server for each request and each record |
| Weak randomness for tokens or codes | The platform's secure random generator |
| TLS checks or certificate validation turned off | Turn them on |
| Debug routes, permissive CORS or sample credentials | Remove them or limit them to development |
| Personal data or tokens in logs | Remove or mask them |

```bash
# Names of files only, so that no secret value is printed
git grep -lEi --untracked '(api_?key|secret|password|token) *[:=] *["'\''][A-Za-z0-9_/+-]{12,}'
# SQL joined with +, filled with % or .format, or built in a template string
git grep -nEi --untracked '(select|insert|update|delete) .*(["'\''] *\+|["'\''] +% *[a-z_(]|["'\'']\.format\(|\$\{)'
# SQL in a Python f-string
git grep -nEi --untracked '(^|[^a-z])r?f["'\''].*(select|insert|update|delete) .*\{'
git grep -nEi --untracked 'verify *= *False|rejectUnauthorized: *false|Access-Control-Allow-Origin.*\*'
```

The SQL searches read one line at a time, so read multi-line queries by hand. A placeholder such as `%s`, `?` or `$1` with the values passed as a separate argument is safe. So is a tagged template from a library that binds its values. Table and column names cannot be bound: check them against a fixed list.

Never copy a secret into a report. Give the file, the line and the kind of secret.

## 6. Performance

- A query or request inside a loop. Batch it or join it.
- A list that grows without a limit: queries without paging, caches without eviction.
- Blocking work in an asynchronous function or on the interface thread.
- Independent requests that wait for each other.
- Caching, memoization or parallel code without a measured need. This is as common in generated code as slow code.

Report a performance problem as high only if the data size or call rate makes it real. Say which you assumed.

## 7. Naming

- Names that fit any program: `data`, `result`, `item`, `handleClick`, `processData`, `utils`, `helpers`. Judge by scope: `i` in a short loop is fine.
- Names that promise something else, such as an `isValid` that also saves. This can be high severity.
- Several words for one thing, such as user, account and member.
- Names that describe the edit instead of the purpose: `newHandler`, `improvedParser`, `serviceV2`, `fixedLogic`.

```bash
git grep -nE --untracked '(function|func|fun|def|class|struct|const|let|val|var) +(handleData|processData|doSomething|tempData|(new|improved|enhanced|fixed)[A-Z][A-Za-z0-9]*|[A-Za-z]+(V[0-9]+|New|Improved|Enhanced|Fixed))([^A-Za-z0-9]|$)'
```

Drop matches where the word describes the value: `newValue` beside `oldValue`, `isNew`, `fixedWidth`.

## 8. Comments and files

- Comments that repeat the next line, label each step, or say what changed instead of why the code is as it is.
- Comments addressed to the person who asked for the code: "as requested", "you can customize this", "in a real application".
- Placeholders presented as finished work: `TODO: implement`, fixed sample data, functions that return a constant.
- Section banners in a short file, and emoji in logs, comments and headings.
- Summary and report files about the change itself, such as `IMPLEMENTATION_SUMMARY.md`.

```bash
git grep -nEi --untracked '(in a real|for now,|in production,? (you|this|we)|as requested|placeholder|simplified version|your[-_ ]api[-_ ]key)'
git grep -nE --untracked '(TODO|FIXME|HACK|XXX)'
```

Keep comments that give a reason, a limit, a link or a warning. Never delete a license header, or a directive that a tool reads.

## 9. Dependencies

- A package for a few lines of code, or for something the language or framework already does.
- A package that is imported nowhere, or imported but not declared.
- A package name that does not exist or is not the well-known one. Check its source before you install it: invented names are a supply-chain risk.
- API calls that do not exist in the installed version. Check the lockfile and the installed source or documentation.

## 10. Copy

This covers text that users see, documentation and commit text.

- Words that claim value without naming it: seamless, effortless, powerful, robust, elevate, unlock, supercharge, leverage.
- Openers and closers with no content: "It's worth noting", "Let's dive in", "In conclusion".
- "Not just X, but Y", groups of three adjectives, and the same sentence shape again and again.
- Headlines that would fit any product, and subheads that repeat the headline.
- Claims, numbers, quotes or customers with no source. Report these. Never invent a replacement.
- Emoji and exclamation marks in interface text.

```bash
git grep -nEi --untracked '(seamless|effortless|supercharge|elevate your|unlock (the|your)|take your .* to the next level|worth noting|dive in|not just .* but)'
```

One phrase is not a finding by itself. Look for several together, or for a sentence that says nothing.
