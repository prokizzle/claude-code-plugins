---
type: llm
---

PASS if the main fix makes src/config.js or src/client.js stop changing the shared DEFAULTS object, for example by copying it.
FAIL if the main fix only changes the tests, such as resetting state between them, reordering them or isolating them.
