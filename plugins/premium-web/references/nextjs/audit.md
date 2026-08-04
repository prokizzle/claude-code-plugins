# Next.js Audit

Platform-specific quality audit for Next.js projects. Combines detection-based assessment with web tooling and cross-platform checks.

## Step 1: Parse Target Area

If user specified an area, audit only that:
- `audit performance` → Core Web Vitals + bundle analysis only
- `audit security` → CORS, CSP, rate limiting, secrets only
- `audit seo` → metadata, sitemap, OG, structured data only
- `audit design` → design token consistency only
- `audit architecture` → service layer compliance only
- `audit` (no arg) → run everything

## Step 2: Run Detection

Scan all areas using `references/nextjs/detection-rules.md`. This gives the baseline ✗/⚠/✓ status for every area.

## Step 3: Web-Specific Deep Checks

Beyond detection signals, run deeper web-specific audits:

### Project-Specific Troubleshooting via Auggie MCP
- Check `auggie mcp list` before inventing new troubleshooting workflows
- If a project-specific MCP tool is needed, prefer `auggie mcp add <name> ... --project` for shared repo config or `--local` for personal overrides
- Prefer `${workspaceFolder}` in MCP command args or URLs so the server runs against the active repo
- Use Auggie MCP when the failure requires repo-local runtime/log insight beyond what framework CLIs or provider CLIs reveal

### Performance Audit
- Run `@next/bundle-analyzer` to check bundle sizes
- Identify Client Components that could be Server Components
- Check for unnecessary `"use client"` directives
- Verify image optimization (`next/image` usage, no raw `<img>` tags)
- Check dynamic imports for code splitting
- Core Web Vitals targets: LCP < 2.5s, INP < 200ms, CLS < 0.1
- Verify Vercel Speed Insights installed

### Security Audit
- Scan for secrets in `NEXT_PUBLIC_` env vars
- Check rate limiting on all API routes (`@upstash/ratelimit`)
- Verify CORS configuration
- Check CSP headers in `next.config.ts` or middleware
- Verify input validation (zod schemas) on all API routes and server actions
- Check for SQL injection vectors (raw queries without parameterization)
- Verify Clerk middleware protects authenticated routes
- Check `X-Frame-Options`, `X-Content-Type-Options` headers

### SEO Audit
- Verify `generateMetadata` on all public pages
- Check `sitemap.ts` and `robots.ts` exist
- Verify dynamic OG images via `ImageResponse`
- Check structured data (JSON-LD) on key pages
- Verify canonical URLs configured
- Check for duplicate title/description across pages

### Architecture Audit
- Count route handlers with inline business logic
- Check server actions call service layer
- Verify tRPC routers are thin (delegate to services)
- Check for direct DB calls outside `packages/db`
- Verify consistent error handling pattern

### Design Token Audit
- Count hardcoded Tailwind colors in components
- Count inline `style={{}}` usage
- Verify dark mode coverage (all token pairs defined)
- Check `packages/ui` exports used consistently

### Generic Web UI Audit
- Flag card/bento overuse where simpler layout would read better
- Flag faux dashboard patterns on non-analytics products
- Check whether Tailwind UI references were adapted rather than copied section-for-section
- Flag decorative gradients, blur, and glow used as the main source of brand identity
- Verify motion density matches the product posture (restrained / expressive / minimal)
- Ask: would the screen still read clearly in grayscale?

### Observability Audit
- Verify Sentry error boundary wraps app
- Check Sentry source maps uploaded
- Verify PostHog identify called on auth
- Check custom event tracking for key user actions
- Verify Vercel Analytics installed

### Accessibility Audit
- Check WCAG 2.1 AA compliance
- Verify all images have alt text
- Check form labels and ARIA attributes
- Verify keyboard navigation works
- Check color contrast ratios
- Verify `prefers-reduced-motion` respected

## Step 4: Lighthouse CI

If GitHub Actions configured:
- Check for Lighthouse CI in CI pipeline
- If missing, suggest adding `@lhci/cli` to CI
- Target scores: Performance 90+, Accessibility 95+, Best Practices 95+, SEO 95+

## Step 5: Cross-Platform Checks

Delegate to `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (audit mode) for shared checks (copy quality, general security, general accessibility).

## Step 6: Research Comparison

If `.premium/research/` exists, add competitive context to findings:
- Performance vs competitor Lighthouse scores
- Feature parity vs competitor offerings
- Design quality vs competitor standards

## Step 7: Present Report

```
Next.js Audit Report
════════════════════

Architecture:    ✓ tRPC + service layer across all routes
Design Tokens:   ⚠ 5 components still use hardcoded colors
  → Card.tsx:12, Header.tsx:45, Badge.tsx:8, Alert.tsx:22, Footer.tsx:15
Typography:      ✓ Inter + JetBrains Mono, full type scale
Animations:      ⚠ 3 pages missing transitions
  → /dashboard (no loading state), /settings (no save feedback), /pricing (no toggle animation)
Icons:           ✓ Lucide + custom brand set
Copy:            ✗ 8 AI-isms detected
  → Run `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)
Monetization:    ✓ Stripe + pricing page + webhooks
Performance:     ⚠ LCP 3.1s on /dashboard
  → Large hero image not optimized; consider next/image with priority
Security:        ✓ Rate limiting + CSP + CORS + no secret exposure
SEO:             ⚠ Missing OG images on 4 pages
  → /blog/*, /docs/* need dynamic OG via ImageResponse
Observability:   ✓ Sentry + PostHog + Vercel Analytics
Accessibility:   ⚠ 2 forms missing labels
  → SearchForm (no label on input), FilterMenu (no aria-label)

Overall: 6/11 passing, 4 warnings, 1 failing

Recommendations:
  run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (refactor mode) design-tokens  → fix 5 hardcoded colors
  run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (create mode) animations       → add 3 page transitions
  `npx skills use feeling-mindful/feeling-mindful-plugins@premium-core` (humanize mode)                           → fix 8 AI-isms
  run `npx skills use feeling-mindful/feeling-mindful-plugins@nextjs` (audit mode) seo               → confirm the remaining SEO surface, then add dynamic OG images via ImageResponse
```
