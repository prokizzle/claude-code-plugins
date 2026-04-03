# Premium Android / Next.js / Astro Sub-Skills Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the remaining 3 monolithic orchestrator skills (premium-android, premium-nextjs, premium-astro) into verb-based sub-skills, following the same pattern established by premium-ios.

**Architecture:** Each platform gets the same 7 skills (research, init, configure, refactor, create, audit, full) with platform-specific detection rules and content. Shared growth/humanize/audit concerns delegate to premium-core.

**Tech Stack:** Claude Code plugin system (SKILL.md frontmatter), markdown references.

**Design doc:** `docs/plans/2026-03-16-orchestrator-sub-skills-design.md`

**Depends on:** `premium-core` plugin (Plan 1) and `premium-ios` sub-skills (Plan 2) as the template.

---

## Approach

Each platform follows the **exact same pattern** as premium-ios. The differences are only in:
1. **Detection signals** — what glob/grep patterns identify each area
2. **Skill content** — platform-specific instructions extracted from each monolithic SKILL.md
3. **Reference files** — each platform keeps its existing references, adds `detection-rules.md`

Use the premium-ios plan as the template. For each platform:
1. Create `references/detection-rules.md` with platform-specific signals
2. Create 7 skills following the same frontmatter pattern
3. Update `plugin.json` (bump to 2.0.0, add premium-core dep note)
4. Delete old monolithic skill
5. Update `marketplace.json` entry

---

## Platform: premium-android

### Content Migration Map

| Old Phase | New Skill | Key Platform Differences from iOS |
|-----------|-----------|-----------------------------------|
| Phase 1 (Infrastructure) | `init` + `configure` | Gradle + version catalog instead of Tuist/SPM; `build.gradle.kts` instead of `Project.swift` |
| Phase 2 (Architecture) | `refactor` | Orbit + Hilt instead of MVI + Factory; `@HiltViewModel` instead of `@Injected` |
| Phase 3 (Design System) | `create` + `refactor` | Material 3 `ColorScheme` instead of native tokens; Lottie Compose instead of native animations; Google Fonts runtime download instead of bundled ttf |
| Phase 3.5 (Growth) | `/premium-core growth` | Same sequence, Google Sign-In instead of Sign in with Apple |
| Phase 4 (Monetization) | `init` + `create` | Play Billing 7+ instead of StoreKit 2; `BillingManager` instead of `StoreManager` |
| Phase 5 (Audit) | `audit` | `./gradlew lint` instead of Axiom; Compose stability checks |

### Detection Rules (Android-specific)

| Area | Missing (✗) | Needs Work (⚠) | Good (✓) |
|------|-------------|-----------------|----------|
| infra | No `build.gradle.kts` or `settings.gradle.kts` | Gradle exists but no version catalog; no Tuist plugin | `./gradlew build` succeeds with all deps |
| architecture | No ViewModel pattern; logic in Composables | MVVM detected; no Orbit/Hilt | Orbit MVI + Hilt for all features |
| design-tokens | Default Material purple theme | Some custom colors but not full `ColorScheme` | Custom `MaterialTheme` with light+dark schemes |
| typography | System font, no custom `Typography` | Google Fonts provider but inconsistent usage | Custom `Typography` with full scale |
| animations | No animations beyond default `AnimatedVisibility` | Some Compose animations but no Lottie | Lottie + custom Compose animations |
| icons | Material Icons defaults for bottom nav | Mix of defaults and custom | Custom icons for nav; Material only for system actions |
| monetization | No Play Billing dependency | BillingClient exists but incomplete | Full billing flow + paywall |
| security | Keys in BuildConfig | Keys in config but not EncryptedSharedPreferences | Proper secret management; ProGuard configured |

### Tasks

- [ ] **Task 1:** Create `plugins/premium-android/references/detection-rules.md`
- [ ] **Task 2:** Create 7 skills in `plugins/premium-android/skills/{research,init,configure,refactor,create,audit,full}/SKILL.md`
- [ ] **Task 3:** Update `plugins/premium-android/.claude-plugin/plugin.json` (v2.0.0)
- [ ] **Task 4:** Delete `plugins/premium-android/skills/premium-android-setup/`
- [ ] **Task 5:** Update marketplace.json entry
- [ ] **Task 6:** Validate structure (7 SKILL.md files, frontmatter valid, under 300 lines each)
- [ ] **Task 7:** Commit

```bash
git add -A plugins/premium-android/ .claude-plugin/marketplace.json
git commit -m "feat(premium-android): migrate monolithic skill to 7 verb-based sub-skills"
```

---

## Platform: premium-nextjs

### Content Migration Map

| Old Phase | New Skill | Key Platform Differences |
|-----------|-----------|--------------------------|
| Phase 0 (Discovery) | `research` | firecrawl + context7 for version verification; DevTools MCP scan |
| Phase 0.5 (Product Vision) | `research` + `/premium-core growth` | Brainstorming + Nova assets early |
| Phase 1 (Ecosystem + Infra) | `init` + `configure` | Turborepo scaffold; Vercel deployment; CMS decision |
| Phase 2 (Architecture) | `refactor` | Multi-tenant, service layer, Inngest, realtime, search |
| Phase 3 (Design System) | `create` + `refactor` | BM25 search; DaisyUI 5 primitives + Tailwind UI reference patterns + Tailwind v4; better-icons MCP |
| Phase 3.5 (Growth) | `/premium-core growth` | + email marketing (Resend + React Email) |
| Phase 4 (Monetization) | `init` + `create` | Stripe + Clerk Billing adapter |
| Phase 5 (Observability) | `audit` + `configure` | Sentry setup skills; PostHog; Vercel Analytics |
| Phase 6 (Launch) | `audit` | Launch readiness checklist |

### Detection Rules (Next.js-specific)

| Area | Missing (✗) | Needs Work (⚠) | Good (✓) |
|------|-------------|-----------------|----------|
| infra | No `package.json` with next dep | Next.js exists but no Turborepo; no `vercel.json` | Turborepo + Vercel linked + deploys |
| architecture | No service layer; logic in route handlers | Some service separation; no tRPC | Service layer + tRPC + Inngest |
| design-tokens | Default DaisyUI theme | Some custom CSS vars but inconsistent | Full Tailwind v4 theme + DaisyUI primitives + adapted Tailwind UI patterns |
| typography | System font stack | Google Fonts loaded but not in theme | Custom fonts in theme + consistent scale |
| animations | No motion library | Some CSS transitions | Motion + View Transitions |
| icons | Mixed icon libraries | Multiple icon sets | Single consistent icon set |
| monetization | No Stripe keys | Stripe exists but incomplete billing flow | Full billing abstraction + pricing page |
| observability | No Sentry/PostHog | Partial setup | Sentry + PostHog + Vercel Analytics |
| security | `.env` committed or CORS missing | Partial security config | Rate limiting + CORS + env audited |

### Tasks

- [ ] **Task 1:** Create `plugins/premium-nextjs/references/detection-rules.md`
- [ ] **Task 2:** Create 7 skills
- [ ] **Task 3:** Update plugin.json (v2.0.0)
- [ ] **Task 4:** Delete `plugins/premium-nextjs/skills/premium-nextjs-setup/`
- [ ] **Task 5:** Update marketplace.json
- [ ] **Task 6:** Validate
- [ ] **Task 7:** Commit

```bash
git add -A plugins/premium-nextjs/ .claude-plugin/marketplace.json
git commit -m "feat(premium-nextjs): migrate monolithic skill to 7 verb-based sub-skills"
```

---

## Platform: premium-astro

### Content Migration Map

| Old Phase | New Skill | Key Differences from Next.js |
|-----------|-----------|------------------------------|
| Phase 0 (Discovery) | `research` | Check `astro.config.mjs` output mode (static/server/hybrid) |
| Phase 1 (Ecosystem + Infra) | `init` + `configure` | Astro integrations instead of Turborepo; `@astrojs/vercel` adapter |
| Phase 2 (Architecture) | `refactor` | Islands architecture rules; `client:*` directive audit; View Transitions; Astro Actions + tRPC; cache headers (no `"use cache"`) |
| Phase 3 (Design System) | `create` + `refactor` | Component split: `.astro` static + React islands; DaisyUI everywhere, Headless UI only in islands |
| Phase 4 (Monetization) | `init` + `create` | Astro Actions for checkout; same Stripe adapter |
| Phase 5 (Observability) | `audit` + `configure` | `@sentry/astro`; verify zero JS on static pages |
| Phase 6 (Launch) | `audit` | + Content Collections validation; island hydration audit |

### Detection Rules (Astro-specific)

| Area | Missing (✗) | Needs Work (⚠) | Good (✓) |
|------|-------------|-----------------|----------|
| infra | No `astro.config.mjs` | Astro exists but no integrations configured; no Vercel adapter | All integrations + Vercel linked |
| architecture | No output mode strategy; logic in pages | Mixed `client:load` everywhere; no service layer | Proper hydration directives; service layer; Astro Actions |
| design-tokens | Default theme | Some custom CSS vars | Full Tailwind v4 theme |
| islands | No React integration | Over-hydrated (`client:load` on everything) | Justified `client:*` per component |
| content | No Content Collections | Untyped content or missing schemas | Typed schemas + `getCollection()` validated |
| monetization | No Stripe | Partial | Full billing + Astro Actions checkout |
| observability | No `@sentry/astro` | Partial | Sentry + PostHog + zero JS on static pages |

### Tasks

- [ ] **Task 1:** Create `plugins/premium-astro/references/detection-rules.md`
- [ ] **Task 2:** Create 7 skills
- [ ] **Task 3:** Update plugin.json (v2.0.0)
- [ ] **Task 4:** Delete `plugins/premium-astro/skills/premium-astro-setup/`
- [ ] **Task 5:** Update marketplace.json
- [ ] **Task 6:** Validate
- [ ] **Task 7:** Commit

```bash
git add -A plugins/premium-astro/ .claude-plugin/marketplace.json
git commit -m "feat(premium-astro): migrate monolithic skill to 7 verb-based sub-skills"
```

---

## Final Validation (All Platforms)

- [ ] **All 5 plugins registered in marketplace.json** — premium-core + 4 platforms
- [ ] **32 total SKILL.md files** — 4 in core + 7 per platform × 4
- [ ] **All old monolithic skills deleted** — premium-*-setup directories removed
- [ ] **All frontmatter valid** — name + description, starts with "Use when", under 1024 chars
- [ ] **All skills under 300 lines** — heavy content in references/
- [ ] **All detection-rules.md created** — one per platform plugin
- [ ] **`find plugins -name "SKILL.md" | wc -l` returns 32+** (may be more if other plugins have skills)

```bash
git add -A
git commit -m "docs: complete orchestrator sub-skills migration across all platforms"
```
