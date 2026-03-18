---
name: premium-humanize
description: Use when auditing and rewriting app copy to remove AI writing patterns. Scans all user-facing text, detects AI-isms, invokes humanizer skill, and verifies results. Triggers on 'humanize copy', 'fix AI writing', 'make copy sound natural', 'remove AI-isms', 'audit copy'
---

# Humanize Copy

Scans all user-facing text for AI writing patterns, invokes the `humanizer` skill to rewrite flagged content, and verifies the results.

## Step 1: Detect Platform + Scan Targets

Detect project type and identify where user-facing copy lives:

**iOS (SwiftUI):**
- `grep -r 'Text("' --include="*.swift"` — inline string literals
- `glob **/*.strings` — Localizable.strings files
- `glob **/*.stringsdict` — pluralization files
- App Store metadata files if present

**Android (Compose):**
- `grep -r 'Text(' --include="*.kt"` — inline string literals
- `glob **/strings.xml` — string resources
- Play Store metadata files if present

**Next.js / Astro (Web):**
- `grep -r '>[^<]+<' --include="*.tsx" --include="*.jsx"` — JSX text content
- `glob **/*.json` matching i18n patterns — translation files
- `glob **/content/**/*.md` — CMS/content markdown
- Marketing page copy in components

**Cross-platform:**
- README.md, CHANGELOG.md
- Error messages, toast/alert strings
- Onboarding flow text
- Paywall/upgrade copy
- Empty state messages
- Button labels, form placeholders

## Step 2: AI-ism Scan

Scan collected text for common AI writing patterns. The `humanizer` skill defines 24 categories. Key patterns to flag:

- **Filler openings:** "Welcome to...", "Discover the power of...", "Unlock..."
- **Superlatives:** "Seamless", "Revolutionary", "Cutting-edge", "State-of-the-art"
- **Hedging:** "It's important to note that...", "In order to..."
- **Corporate voice:** "Leverage", "Utilize", "Facilitate", "Streamline"
- **AI-specific tells:** "As an AI...", "I'd be happy to...", "Let me help you..."
- **Empty promises:** "Transform your...", "Elevate your...", "Supercharge your..."
- **Redundant pairs:** "Simple and easy", "Quick and fast"

Report count and examples:
```
Found 8 AI-isms across 14 strings:

  OnboardingView.swift:12  "Discover the power of mindful meditation"
  PaywallView.swift:45     "Unlock your full potential with Premium"
  EmptyState.swift:8       "It looks like you haven't added any sessions yet"
  ...
```

## Step 3: User Confirmation

Present findings and ask: "Fix all? Or review individually?"

If no AI-isms found: "Copy looks clean — no AI-isms detected." and exit.

## Step 4: Invoke Humanizer

Invoke the `humanizer` skill from the `marketing-skills` plugin with the flagged content. The humanizer:
- Analyzes each string against 24 AI-ism categories
- Rewrites to sound natural and human
- Preserves meaning and intent
- Matches the app's brand voice (from `product-marketing-context` if available)

## Step 5: Verify

Re-scan all text after humanizer has run. Report:
- How many strings were rewritten
- Any remaining AI-isms (may need manual attention)
- Before/after examples for user review

## Step 6: Apply

Apply the rewritten copy to the source files. Platform-specific:
- **iOS:** Update `Text()` literals or `.strings` files
- **Android:** Update `strings.xml` or `Text()` literals
- **Web:** Update JSX content or i18n files
