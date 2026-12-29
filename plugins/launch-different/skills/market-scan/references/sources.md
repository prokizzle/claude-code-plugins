# Sources for a market scan

## Rules for every source

- Read public pages only: pages that anyone can open without signing in.
- Do not get around a login, a paywall, a rate limit or a robots rule. If a site blocks you,
  record it under "Sources that failed" and move on.
- Do not create accounts, post, vote or send messages.
- Every signal needs a URL that you read. A search result snippet is enough to find a page, not
  to describe it; open the page when the details matter.
- Record the date shown on the page. Do not guess one from the URL.

## Source groups

Search each group with the category and differentiator queries. Skip a group that does not fit
the product, and say why.

| Group | Where | What to look for |
|---|---|---|
| Launch sites | Product Hunt, Hacker News "Show HN", Indie Hackers products | New products in the category; upvotes and comments as traction |
| Code | GitHub search and trending, package registries (npm, PyPI, crates.io) | Open-source tools that do the same job; stars and recent commits |
| App stores | Apple App Store and Google Play search results and category charts | New apps in the category; ratings count and recent reviews |
| Competitors | Each `[watch].competitors` URL, plus their blog or release notes | Features shipped in the window that close the gap with the product |
| Discussion | Reddit, Hacker News comments, public forums for the category | Complaints about current tools; requests nobody is meeting |

## Reading traction

Count only what the page shows. Examples of real traction: a ratings count with recent reviews,
stars that grew in the window, a public revenue figure, a pricing page with paying tiers and
customer logos. Not traction: a launch post with no responses, a waitlist with no number, a claim
of "thousands of users" without a source. When in doubt, write the evidence and let `viability`
weigh it.

## Spotting crowding

The category is crowding when several launches in the window make the same claim as "What makes
it different", and at least one has traction. Report the count and the links. A busy category
with no overlap on the claim is not crowding for this product.
