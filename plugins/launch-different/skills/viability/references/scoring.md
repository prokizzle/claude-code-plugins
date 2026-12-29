# Scoring the four parts

Pick the anchor that fits best, then move up or down within its band. Cite the signals. When two
anchors fit, take the lower one and say why. A score you cannot support with a signal or a number
from the user belongs in the lowest band that the evidence allows.

## Differentiation (higher is better)

Compare the claim under "What makes it different" with the scan's signals.

| Score | Anchor |
|---|---|
| 0–20 | Several recent launches make the same claim, and at least one has traction |
| 21–40 | The claim is common; the product differs only in style, price or polish |
| 41–60 | A few launches overlap; the product has one real difference that a buyer would notice |
| 61–80 | No recent launch makes this claim; the closest alternatives solve a nearby problem |
| 81–100 | Nothing found that does this, and the scan searched the obvious places |

If the claim is marked `(unclear)`, cap differentiation at 40: an unclear difference reads as
none to a buyer.

## Velocity (higher is worse)

Count the launches in the window that overlap the claim (overlap `high` or `some`).

| Score | Anchor |
|---|---|
| 0–20 | None, or one with no traction |
| 21–40 | Two or three, little traction |
| 41–60 | Four to six, or one with clear traction |
| 61–80 | Seven or more, or several with traction |
| 81–100 | A wave: many launches, and a large company entered the category in the window |

## Validation (higher is better)

Use the user's numbers and any public evidence of demand for this product, not for the category.

| Score | Anchor |
|---|---|
| 0–20 | No evidence yet |
| 21–40 | Interest without commitment: a few replies, likes or stars |
| 41–60 | A waitlist or sign-ups in the tens, or people asking when it ships |
| 61–80 | Hundreds signed up, or people already using it and coming back |
| 81–100 | People are paying, or have pre-paid |

## Clone risk (higher is worse)

How hard would it be for one person with AI coding tools to copy the product's difference?

| Score | Anchor |
|---|---|
| 0–20 | The difference rests on something hard to get: proprietary data, a network, a licence, deep domain knowledge |
| 21–40 | It needs real engineering, hardware access or months of tuning |
| 41–60 | A strong developer could copy it in a few weeks |
| 61–80 | A weekend project with current tools |
| 81–100 | A prompt and a template |

## Worked example

Differentiation 55, velocity 70, validation 40, clone risk 65, default weights:

```text
0.4 × 55 + 0.3 × (100 − 70) + 0.2 × 40 + 0.1 × (100 − 65)
= 22 + 9 + 8 + 3.5 = 42.5 → 43
```

Velocity costs the most here: 70 leaves only 9 of a possible 30 points.
