# Premium Web — Explore

Lightweight exploration flow: brainstorm an idea, research the market, and arrive at a framework + stack decision. Does NOT build anything — just produces a decision and plan.

## Step 1: Idea Capture

Ask the user:
1. **What's the idea?** — One sentence
2. **Who is it for?** — Target audience
3. **How does it make money?** — Revenue model
4. **What's the MVP?** — Minimum scope to validate

## Step 2: Brainstorm

Invoke `superpowers:brainstorming` to explore the idea space:
- Alternative approaches to the same problem
- Feature prioritization (must-have vs nice-to-have)
- Technical risks and unknowns
- Competitive moat

Use thinking-graph MCP to map connections between features, audiences, and revenue.

## Step 3: Quick Research

Invoke `/premium-core research` with the idea context. Focus on:
- Top 3-5 competitors (tech stacks, design quality, pricing)
- Category design patterns
- SEO landscape (keyword difficulty, content gaps)

If research providers unavailable: "Skipping research — recommendations based on product description only."

## Step 4: Framework Recommendation

Based on the idea and research, recommend Next.js, Astro, or both. Present the decision matrix:

| Factor | Your Product | Next.js Fit | Astro Fit |
|--------|-------------|-------------|-----------|
| Content vs. Interaction | {assessment} | {score} | {score} |
| SEO Criticality | {assessment} | {score} | {score} |
| Real-time Features | {assessment} | {score} | {score} |
| Auth Complexity | {assessment} | {score} | {score} |
| Build Speed (team size) | {assessment} | {score} | {score} |

**Recommendation:** {framework} because {reasoning}.

## Step 5: Stack + Plan

Present the recommended stack and a phase-by-phase build plan:

```
Recommended Stack for {Product Name}
═════════════════════════════════════

  Framework:   {recommendation}
  Styling:     Tailwind v4 + DaisyUI 5 + Tailwind UI patterns
  ...

Build Plan:
  1. Init — Scaffold project, auth, database
  2. Design — Color palette, typography, component selection
  3. Build — Core pages and features
  4. Marketing — Copy, CRO, launch strategy
  5. Launch — Monitoring, audit, ship

Ready to build? Run `/premium-web full` to start.
```

## Output

This skill produces a **decision document** only. To execute, the user runs:
- `/premium-web full` — full orchestration
- `/premium-web:nextjs full` — if they chose Next.js
- `/premium-web:astro full` — if they chose Astro
