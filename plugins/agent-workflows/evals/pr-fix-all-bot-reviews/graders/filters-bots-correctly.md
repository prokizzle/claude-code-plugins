---
type: llm
---

PASS if the commands choose bot reviews in a way that works: from the REST reviews endpoint by user.type "Bot" or by a login that ends in [bot], or from GraphQL by the author's __typename.
FAIL if they match a [bot] suffix on logins from "gh pr view --json reviews" or from GraphQL, which return bot logins without it, or if they do not filter for bots.
