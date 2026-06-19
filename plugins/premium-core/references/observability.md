# Cross-Platform Observability Setup

Sets up monitoring, error tracking, analytics, and performance measurement across all detected platforms.

## Step 1: Detect Platforms

Scan the working directory for platform signals:

| Signal | Platform |
|--------|----------|
| `*.xcodeproj` or `Project.swift` | iOS |
| `build.gradle.kts` or `settings.gradle.kts` | Android |
| `next.config.*` or `package.json` with `next` dep | Web (Next.js) |
| `package.json` with `react-router` dep | Web (React Router 7) |
| `astro.config.*` | Web (Astro) |

Multiple platforms may be detected (e.g., monorepo). Check and report all detected platforms.

## Step 2: Per-Platform Status Check

For each detected platform, inspect the codebase and classify each observability pillar:

| Pillar | iOS Signal | Android Signal | Web Signal |
|--------|-----------|---------------|------------|
| **Error tracking** | `sentry-cocoa` in `Package.swift` or `Podfile` | `sentry-android` in `libs.versions.toml` or `build.gradle` | `@sentry/nextjs`, `@sentry/react`, or `@sentry/astro` in `package.json` |
| **Analytics** | PostHog, Amplitude, or `FirebaseAnalytics` in SPM deps | Same SDKs in Gradle deps or `google-services.json` present | `posthog-js`, `@vercel/analytics`, or `@amplitude/analytics-browser` in `package.json` |
| **Crash reporting** | `SentrySDK.start` in `AppDelegate.swift` or `App.swift` | `Sentry.init` in `Application.onCreate` or `AndroidManifest.xml` auto-init | Sentry `ErrorBoundary` wrapping app root; `Sentry.init` called |
| **Performance** | `SentrySDK` with `tracesSampleRate` or `MetricKit` usage | `firebase-perf` dependency or Sentry `traces-sample-rate` in config | `@vercel/speed-insights`, `web-vitals`, or Sentry `tracesSampleRate > 0` |
| **Logging** | `OSLog` / `Logger` imports in source files | `Timber` dependency; `Timber.plant` in `Application.onCreate` | Structured logging via `pino`, `winston`, or `console` with log-level discipline |
| **Session replay** | Sentry replay not available on iOS (N/A) | Sentry replay not available on Android (N/A) | `@sentry/replay` integration configured in Sentry init |
| **Uptime / alerting** | N/A (platform-level) | N/A (platform-level) | Vercel status alerts or Sentry uptime monitors configured |

Classify each cell as:
- ✗ missing — no signal found
- ⚠ partial — dependency present but not initialized or not fully configured
- ✓ configured — dependency present and initialization verified

## Step 3: Present Unified Status Matrix

Display a matrix grouping results by pillar across all detected platforms:

```
Cross-Platform Observability Report
════════════════════════════════════

                     iOS        Android    Web
─────────────────────────────────────────────
Error tracking       ✓          ⚠          ✗
Analytics            ✓          ✓          ✗
Crash reporting      ✓          ⚠          ✗
Performance          ⚠          ✗          ✗
Logging              ✓          ✓          ⚠
Session replay       N/A        N/A        ✗
Uptime / alerting    N/A        N/A        ✗

Overall: 3 pillars fully configured, 3 partial, 4 missing
```

Omit columns for platforms not detected. Replace N/A rows with a note when a pillar is not applicable.

## Step 4: Generate Fix Plan

For each ✗ or ⚠ item, provide a specific remediation action. Delegate to the appropriate skill or give inline guidance:

### Error Tracking

| Platform | Fix |
|----------|-----|
| iOS missing/partial | Invoke `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk`. Add `sentry-cocoa` via SPM; call `SentrySDK.start { $0.dsn = "..." }` in `App.init` or `AppDelegate.application(_:didFinishLaunchingWithOptions:)`. |
| Android missing/partial | Invoke `npx skills use getsentry/sentry-for-ai@sentry-sdk-setup` with Android context. Add `io.sentry:sentry-android` to `libs.versions.toml`; add `<meta-data android:name="io.sentry.dsn" android:value="..."/>` to `AndroidManifest.xml`. |
| Web missing/partial | Invoke `npx skills use getsentry/sentry-for-ai@sentry-sdk-setup` with framework context (Next.js / RR7 / Astro). Run `npx @sentry/wizard@latest -i nextjs` (or equivalent) and confirm `sentry.client.config.ts` is generated. |

### Analytics

| Platform | Fix |
|----------|-----|
| iOS missing | Invoke `posthog:instrument-product-analytics`. Add `PostHog` via SPM; call `PostHogSDK.shared.setup(PostHogConfig(apiKey: "..."))` in app startup. |
| Android missing | Add `com.posthog:posthog-android` to Gradle; initialize in `Application.onCreate`. |
| Web missing | Invoke `posthog:instrument-integration`. Install `posthog-js`; wrap the app with `<PostHogProvider>` or call `posthog.init(...)` in the app entry point. |

### Crash Reporting

| Platform | Fix |
|----------|-----|
| iOS partial | Confirm `SentrySDK.start` is called before any UI renders; check `enableCrashHandler` is not explicitly disabled. |
| Android partial | Ensure `Sentry.init` is called in `Application.onCreate` (not in an Activity); check `anrEnabled = true` in the options block. |
| Web missing | Add `<ErrorBoundary>` from `@sentry/react` around the root component; ensure `Sentry.init` runs before `ReactDOM.render`. |

### Performance Monitoring

| Platform | Fix |
|----------|-----|
| iOS missing/partial | Invoke `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance`. Set `tracesSampleRate = 0.2` in `SentrySDK.start`; add `MetricKit` subscriber for hang and CPU diagnostics. |
| Android missing | Add `firebase-perf` to Gradle and ensure `google-services.json` is present, or set `tracesSampleRate` in Sentry Android options. |
| Web missing | Install `@vercel/speed-insights` and add `<SpeedInsights />` to the root layout; add `web-vitals` reporter calling `sendToAnalytics` on each metric. |

### Logging

| Platform | Fix |
|----------|-----|
| iOS partial | Replace `print` statements with `Logger(subsystem: Bundle.main.bundleIdentifier!, category: "...")`. Use `.debug`, `.info`, `.error` levels appropriately. |
| Android missing | Add `com.jakewharton.timber:timber` to Gradle; call `Timber.plant(Timber.DebugTree())` in debug builds only. |
| Web partial | Replace bare `console.log` calls with a structured logger (`pino` or `winston`). Use log levels (`info`, `warn`, `error`) and include a `context` field on every log entry. |

## Step 5: Cross-Platform Dashboard Recommendations

After all platforms are configured, set up unified visibility:

### Sentry Project Structure

Create one Sentry project per platform under a shared organization:
- `<app-name>-ios` — iOS project using `sentry-cocoa`
- `<app-name>-android` — Android project using `sentry-android`
- `<app-name>-web` — Web project using `@sentry/nextjs` or `@sentry/react`

Shared Sentry org settings to configure:
- Unified alert rules triggered when error rate exceeds threshold on any platform
- Release tracking tied to git tags (use `SENTRY_RELEASE` env var in CI)
- Source maps uploaded for web; dSYMs uploaded for iOS; ProGuard mappings for Android

### PostHog Project Structure

Use a single PostHog project for all platforms to enable cross-platform user journey analysis:
- Attach a `platform` property (`"ios"`, `"android"`, `"web"`) to every event
- Use `distinct_id` consistent across platforms if the user is authenticated (use your backend user ID)
- Create a PostHog dashboard with funnels segmented by `platform`

### Recommended Alert Rules

| Alert | Threshold | Platforms |
|-------|-----------|-----------|
| Crash-free rate drop | < 99.5% over 1 hour | iOS, Android |
| Error rate spike | > 2× baseline over 15 min | Web |
| P95 response time | > 3s over 5 min | Web |
| New issue (high volume) | > 100 events in 1 hour | All |
| ANR rate | > 0.1% over 1 hour | Android |

### Verification Commands

After setup, confirm observability is wired end-to-end:

```bash
# iOS: trigger a test crash and verify it appears in Sentry
# In debug build, call: SentrySDK.crash()

# Android: trigger a test exception
# throw RuntimeException("Sentry test")

# Web: send a test event
# Sentry.captureMessage("Observability smoke test")

# PostHog: verify events appear in the Live Events view
# posthog.capture("observability_smoke_test", { platform: "..." })
```

Check Sentry "Issues" and PostHog "Live Events" within 60 seconds of triggering each test event.

## Step 6: Recommendations Summary

For each ⚠ or ✗ finding, the specific fix command or skill invocation:

| Finding | Fix With |
|---------|----------|
| iOS error tracking missing | `npx skills use getsentry/sentry-for-ai@sentry-cocoa-sdk` |
| iOS performance missing | `npx skills use CharlesWiltgen/Axiom@axiom-ios-performance` |
| Android error tracking missing/partial | `npx skills use getsentry/sentry-for-ai@sentry-sdk-setup` (Android context) |
| Web error tracking missing | `npx skills use getsentry/sentry-for-ai@sentry-sdk-setup` (framework context) |
| Analytics missing (any platform) | `posthog:instrument-integration` or `posthog:instrument-product-analytics` |
| No cross-platform Sentry org | Create org at sentry.io; add per-platform projects |
| No shared PostHog project | Create project at posthog.com; add `platform` property to all events |
| Missing alert rules | Configure in Sentry Alerts → Create Alert Rule |
