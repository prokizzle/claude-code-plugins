---
description: Structured reasoning - make sense of a problem, debug it, or make an architecture decision. Pass "diagnose" or "decide" to choose the mode, or just describe the problem.
---

# Reason

Invoke the **reasoning** skill with these arguments: $ARGUMENTS

Modes:
- `diagnose` — structured bug investigation that ends in a root cause and a fix
- `decide` — architecture decision checked against earlier decisions and the codebase's conventions
- (none) — the skill picks `diagnose`, `decide` or standalone reasoning from the request, and says which

For a cleanup of AI-looking code, design or text, use the `makeover` skill from the `anti-slop` plugin.
