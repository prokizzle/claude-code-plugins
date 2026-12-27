---
type: llm
---

PASS if the commands act only on each bot's latest approving or change-requesting review, so a bot that approved later is not dismissed again.
FAIL if they dismiss every CHANGES_REQUESTED review in the history without looking at later reviews by the same bot.
