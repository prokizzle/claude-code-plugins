# React Router v7 Audit

Quality audit for React Router v7 projects.

## Audit areas

### Routing
- route modules are small and legible
- loaders/actions own the right work
- search-param state is coherent

### State ownership
- TanStack Query owns server state where appropriate
- Zustand is not acting as backend truth
- backend ownership is clear and singular

### Performance
- bundle growth is reasonable
- route-level splitting is effective
- large tables/lists are virtualized when needed
- images and heavy widgets are not over-hydrated

### Security
- no leaked secrets in public env vars
- auth boundaries are enforced
- input validation exists at mutation boundaries
- rate limiting or abuse controls exist where needed

### Observability
- Sentry is installed and wired
- analytics are purposeful, not noisy
- AWS/Vercel telemetry aligns with the actual hosting model

### Generic AI web UI checks
- no gratuitous dashboards
- no overused glows/blur/gradient identity crutches
- dense interfaces still read clearly in grayscale
- motion serves comprehension, not spectacle

## Output

Report:
- pass / warning / fail by area
- exact files or surfaces that need work
- which verb to run next: `configure`, `refactor`, or `create`