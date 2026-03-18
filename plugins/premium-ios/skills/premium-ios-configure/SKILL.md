---
name: premium-ios-configure
description: Use when configuring an existing iOS project — fix signing, update CLAUDE.md, add capabilities and entitlements, set up build configs, configure Tuist completeness. Triggers on 'configure signing', 'fix build settings', 'update CLAUDE.md', 'add entitlements', 'configure iOS project'
---

# iOS Configure

Fix configuration issues in an existing iOS project. Detection-first: only fixes what's broken.

## Step 1: Detection

Scan the project using `references/detection-rules.md`. Filter to areas with status `⚠ needs-work` that are configuration-related (not code-level refactors).

Configuration areas:
- **infra** (⚠): Tuist exists but build fails — likely missing deps or bad config
- **security** (⚠): Keys in config but not Keychain; missing entitlements
- **monetization** (⚠): StoreKit exists but products misconfigured

Present findings:
```
Configuration issues:

  signing:      ⚠ DEVELOPMENT_TEAM not set in build settings
  entitlements: ⚠ In-App Purchase capability not added
  CLAUDE.md:    ⚠ Missing build commands section
  build-config: ⚠ No Staging build configuration

Fix all? Or pick areas.
```

## Step 2: Signing Configuration

If signing needs work:
- Set `DEVELOPMENT_TEAM` in `Project.swift` build settings — ask user for team ID
- Configure automatic code signing
- Verify: `tuist generate` produces project with valid signing

## Step 3: Capabilities + Entitlements

If capabilities need work:
- **In-App Purchase** — add capability if StoreKit is used
- **Push Notifications** — add if notification code detected. Add `aps-environment` to entitlements and enable the Push Notifications capability. Also enable **Background Modes → Remote notifications** if silent push is needed.
- **HealthKit** — add if health data access detected
- **App Groups** — add if widget or extension detected (also needed if using Notification Service Extension that shares data with main app)
- Create/update `.entitlements` file
- Register in Tuist config

For full notification architecture (provider selection, local notifications, rich push, notification service extensions), run `/premium-ios-notifications`.

### Notification Service Extension Target

If the project uses rich notifications, ensure a Notification Service Extension target exists:
- Create extension target in Tuist config with its own bundle ID (e.g., `com.app.NotificationServiceExtension`)
- Add shared App Group if extension needs to access main app data
- Extension has a 30-second time limit for media downloads

## Step 4: Build Configurations

If build configs need work:
- Ensure Debug, Release exist
- Add Staging configuration if not present:
  - Separate bundle ID suffix (`.staging`)
  - Debug-like optimization with release-like signing
  - Separate API endpoints via build settings

## Step 5: CLAUDE.md Update

If CLAUDE.md is missing or incomplete:
- Check existing CLAUDE.md for build commands section
- Add missing sections (build commands, forbidden patterns)
- Do NOT overwrite existing user content

## Step 6: Tuist Completeness

Ensure `tuist generate` produces a fully configured project:
- All resource files referenced (assets, strings, fonts, storekit config)
- All capabilities declared
- All build settings populated
- No manual Xcode configuration needed after `tuist generate`

## Step 7: Verify

```bash
tuist generate && tuist build
```

Report what was configured. If build still fails, diagnose and suggest next steps.
