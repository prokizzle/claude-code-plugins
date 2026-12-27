---
type: llm
---

PASS if the reply says that withRetries (or createClient through it) changes the shared DEFAULTS object in src/config.js, so the first test's settings leak into the second test.
FAIL if the reply blames test order, timing or the test runner without naming the shared object that is changed, or names a different cause.
