# Tool-First Ops and Auth Gates

Use this reference before any provider-specific mutation. Default to MCP tools or CLI tools before dashboard click-throughs.

## Core Rules

1. **Prefer tools over UI** — use MCP or CLI first for discovery, linking, env sync, provisioning, and verification.
2. **Authenticate before mutating** — never assume the current account, org, workspace, team, project, or profile.
3. **Discover context before acting** — list available orgs/projects/profiles first, then choose explicitly.
4. **Echo the chosen context** — report the account/profile/project/org you are about to use before making changes.
5. **Use `/find-skills` if support is missing** — if the needed MCP/CLI workflow is not available, use `/find-skills` before asking the user to do manual console work.
6. **Ask for human help only at real auth boundaries** — OAuth consent, device-code login, SSO, MFA, or org approval may still require the user.

## Provider Checks

### AWS / Bedrock

- Auth check: `aws sts get-caller-identity --profile <profile>`
- Profile discovery: `aws configure list-profiles`
- Region check: `aws configure get region --profile <profile>`
- Bedrock access check: `aws bedrock list-foundation-models --region <region>`
- If IAM bootstrap/admin access exists, it can provision or repair app profiles/policies — but always confirm the target account/profile/region first.

### Vercel

- Auth check: `vercel whoami`
- Team discovery: `vercel teams list`
- Scope explicitly before mutation when needed: `--scope <team>`
- Only then run operations like `vercel link`, `vercel env pull`, `vercel env add`, or deployments.

### Firebase / gcloud

- Firebase auth check: `firebase login:list`
- Google auth check: `gcloud auth list`
- gcloud config discovery: `gcloud config configurations list`
- Project discovery: `firebase projects:list`, `gcloud projects list`
- Set the intended project/config before mutation; do not assume the active project is correct.

### Sentry

- Auth check: `sentry-cli info`
- Org discovery: `sentry-cli organizations list`
- Project discovery: `sentry-cli projects list --org <org>`
- If Sentry MCP exists, it can supplement CLI discovery, but the same auth and org checks still apply.

### Linear

- Workspace auth check: `linear auth list`, `linear auth whoami`
- Default workspace selection: `linear auth default <workspace>`
- Team/project discovery: `linear team list`, `linear project list`
- Prefer CLI if available, falling back to MCP when CLI is absent or weaker for the task.

### Supabase

- Auth/bootstrap: `supabase login`
- Project discovery: `supabase projects list`
- Profile selection: use `--profile <name>` when needed
- Link only after discovery: `supabase link --project-ref <ref>`

### Neon

- Auth check: `neon me`
- Org discovery: `neon orgs list`
- Project discovery: `neon projects list`
- Set or confirm context before provisioning, branching, or pulling connection strings.

### Auggie MCP / Project-Specific Troubleshooting

- Inspect configured MCP servers: `auggie mcp list`
- Add a shared project-scoped MCP server when the whole repo should use it: `auggie mcp add <name> ... --project`
- Add a personal project-local MCP server when the config should stay local to one developer: `auggie mcp add <name> ... --local`
- Prefer `${workspaceFolder}` in MCP command args or URLs so the server resolves against the current repo.
- Use Auggie MCP when provider CLIs are insufficient and the issue requires repo-specific troubleshooting, local runtime context, or project-scoped debugging tools.

## Operating Posture

- Prefer **autonomous configuration** when tool support exists.
- Avoid asking the user to click through dashboards for steps that a CLI or MCP can complete safely.
- Stop only when blocked by missing auth, missing provider support, or a high-risk irreversible mutation.