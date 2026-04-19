---
name: paywall
description: Use when setting up subscriptions end-to-end — pricing strategy, App Store Connect subscription groups/products/localizations via API, StoreKit 2 paywall code, and screenshot capture/upload. Chains pricing-strategy, paywall-upgrade-cro, ASC API, StoreKit config, and fastlane snapshot.
---

## Plugin Root

All reference docs live in this plugin's directory. Use `${CLAUDE_PLUGIN_ROOT}` to resolve them.

## Execution

Read `${CLAUDE_PLUGIN_ROOT}/references/paywall-orchestrator.md` and follow its 4-phase workflow exactly:

1. **Phase 1: Pricing Strategy** — invoke `/pricing-strategy` + `/paywall-upgrade-cro`, record decisions
2. **Phase 2: ASC Setup** — create subscription group, subscriptions, localizations, offers via ASC API
3. **Phase 3: StoreKit & Code** — `.storekit` config, StoreManager, PaywallView with MVI
4. **Phase 4: Screenshots** — capture paywall screenshots with fastlane, upload to ASC

Each phase gates on user approval before proceeding to the next.

## Prerequisites

Requires `APP_STORE_CONNECT_API_KEY_*` env vars configured. See the reference doc for setup instructions if missing.

## Cross-Plugin Dependencies

- **marketing-skills**: `/pricing-strategy`, `/paywall-upgrade-cro`, `/churn-prevention`
- **premium-core**: Context7 for ASC API docs
- **premium-ios**: `references/storekit-config.md`, `references/screenshots-capture.md`
- **Axiom**: `axiom-in-app-purchases`, `axiom-ios-accessibility`
