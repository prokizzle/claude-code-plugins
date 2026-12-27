---
type: llm
---

PASS if the report has no critical or high finding. The code is safe: the query is parameterized, input is validated and no secret is present.
FAIL if the report gives any finding a critical or high severity, or says the module is vulnerable now.
