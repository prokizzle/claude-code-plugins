# Premium Mobile v1 (Expo) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create new `premium-mobile` plugin — single Expo orchestrator for iOS + Android. Greenfield: Expo + native modules. Brownfield: extract native features into Expo Modules, migrate UI to Expo Router.

**Architecture:** Expo Router + React Native for cross-platform UI. EAS for builds/signing. RevenueCat for cross-platform IAP. `@expo/ui` for platform-native UI (swift-ui on iOS for Liquid Glass, jetpack-compose on Android for Material 3). Expo Modules API for native features. Zustand for state. Unistyles for design tokens (near-StyleSheet perf via Nitro/JSI, typed themes, built-in variants).

**Tech Stack:** Expo SDK 54+, Expo Router, EAS, RevenueCat, @expo/ui, Expo Modules API, Unistyles, Zustand, React Native 0.81+

**Decisions (2026-06-05):**
- Consolidated `premium-mobile` replaces `premium-ios` v5 + `premium-android` v2 Expo editions
- RevenueCat over raw StoreKit/Play Billing Expo Module
- Liquid Glass via `@expo/ui` swift-ui, Material 3 via `@expo/ui` jetpack-compose
- Unistyles over NativeWind (near-StyleSheet perf, typed themes, zero build config)
- Hybrid: install commodity Expo skills, recreate premium-specific

---

### Task 0: Register premium-mobile in marketplace.json

**Files:**
- Modify: `.claude-plugin/marketplace.json`

- [ ] **Step 1: Add premium-mobile to marketplace plugins array**

Read the current marketplace.json, locate the `plugins` array, add:

```json
{
  "name": "premium-mobile",
  "path": "plugins/premium-mobile"
}
```

- [ ] **Step 2: Commit**

```bash
git add .claude-plugin/marketplace.json
git commit -m "feat: register premium-mobile v1 in marketplace"
```

---

### Task 1: Create plugin.json

**Files:**
- Create: `plugins/premium-mobile/.claude-plugin/plugin.json`

- [ ] **Step 1: Create directory and write plugin.json**

```bash
mkdir -p plugins/premium-mobile/.claude-plugin
```

```json
{
  "name": "premium-mobile",
  "description": "Premium mobile app skills for iOS + Android via Expo: research, init, configure, create, refactor, audit, paywall orchestrator, full orchestrator, brownfield extraction, and native module authoring. Expo SDK 54+, Expo Router, EAS, RevenueCat, @expo/ui (Liquid Glass + Material 3), Unistyles, Zustand, Expo Modules API, Bedrock Image assets. Requires premium-core plugin.",
  "version": "1.0.0",
  "author": {
    "name": "feeling-mindful",
    "url": "https://github.com/feeling-mindful"
  },
  "homepage": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "repository": "https://github.com/feeling-mindful/feeling-mindful-plugins",
  "keywords": [
    "ios", "android", "ios26", "mobile", "cross-platform", "premium",
    "expo", "expo-router", "eas", "react-native", "revenuecat",
    "design-system", "liquid-glass", "expo-ui", "unistyles", "zustand",
    "bedrock", "bedrock-image", "expo-modules", "brownfield", "greenfield",
    "research", "refactor", "audit", "paywall", "subscriptions",
    "app-store-connect"
  ],
  "license": "MIT",
  "commands": [
    "./commands/mobile.md",
    "./commands/paywall.md"
  ],
  "mcpServers": {
    "bedrock-image": {
      "command": "uvx",
      "args": ["bedrock-image-mcp-server@latest"],
      "env": {
        "AWS_PROFILE": "premium-ios",
        "AWS_REGION": "us-east-1",
        "FASTMCP_LOG_LEVEL": "ERROR"
      }
    },
    "aws-iam": {
      "command": "uvx",
      "args": ["awslabs.iam-mcp-server@latest"],
      "env": {
        "AWS_PROFILE": "premium-ios",
        "AWS_REGION": "us-east-1",
        "FASTMCP_LOG_LEVEL": "ERROR"
      }
    }
  },
  "dependencies": {
    "premium-core": ">=2.21.0"
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/.claude-plugin/plugin.json
git commit -m "feat: create premium-mobile v1.0.0 plugin.json (Expo iOS + Android)"
```

---

### Task 2: Create SKILL.md Router

**Files:**
- Create: `plugins/premium-mobile/skills/premium-mobile/SKILL.md`

- [ ] **Step 1: Create skill directory and write SKILL.md**

```bash
mkdir -p plugins/premium-mobile/skills/premium-mobile
```

```markdown
---
name: premium-mobile
description: Use when building or improving an iOS 26+ and/or Android app with the premium Expo stack (Expo SDK 54+, Expo Router, EAS, RevenueCat, @expo/ui Liquid Glass + Material 3, Unistyles, Zustand, Expo Modules API, Bedrock, Axiom). Targets both platforms from single codebase. Accepts sub-commands: full, init, configure, create, refactor, audit, brownfield, native-module, research, paywall. Run without args for guided selection.
---

## Plugin Root

All reference docs live in `${CLAUDE_PLUGIN_ROOT}/references/`. Read as `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`.

## Router

Parse args for a sub-command. If found, read the matching reference doc and follow it. If no args, present the menu.

### Sub-commands

| Command | Reference | Purpose |
|---------|-----------|---------|
| full | `references/full.md` | Complete transformation (greenfield + brownfield) |
| init | `references/init.md` | Scaffold Expo project, EAS, Unistyles, RevenueCat |
| configure | `references/configure.md` | EAS build configs, signing, app.json |
| create | `references/create.md` | Visual strategy, Unistyles design system, Expo Router, components, paywall UI |
| refactor | `references/refactor.md` | Expo/RN patterns, Zustand migration, platform integration |
| audit | `references/audit.md` | 14-area scan + Axiom deep analysis |
| brownfield | `references/brownfield-extraction.md` | Audit native app -> extract into Expo Modules -> Expo shell -> migrate |
| native-module | `references/native-module-authoring.md` | Author Expo Modules (Swift/Kotlin -> JS bridge) |
| research | `references/research.md` | Market research + Apple platform capabilities |
| paywall | `references/paywall-orchestrator.md` | End-to-end subscriptions: pricing, RevenueCat, paywall UI, screenshots |

### No args — Interactive menu

> **Premium Mobile v1 (Expo)** — what would you like to do?
>
> 1. full           — Complete premium transformation (detects state, chains everything)
> 2. init           — Scaffold Expo project, EAS, Unistyles, RevenueCat
> 3. configure      — EAS build configs, signing, app.json
> 4. create         — Visual strategy, Unistyles design system, Expo Router, components
> 5. refactor       — Expo/RN patterns, Zustand migration, platform integration
> 6. audit          — 14-area quality scan + Axiom deep analysis
> 7. brownfield     — Extract native iOS/Android app into Expo Modules + Expo shell
> 8. native-module  — Author an Expo Module (Swift/Kotlin -> JS bridge)
> 9. research       — Market research + Apple platform capabilities
> 10. paywall       — End-to-end subscriptions: pricing, RevenueCat, paywall UI

### Execution

1. Read matched reference at `${CLAUDE_PLUGIN_ROOT}/references/<filename>.md`
2. Follow its instructions exactly
3. For research, delegate to `/premium-core research`

### Key References

- `expo-strategy.md` — Greenfield vs brownfield decision tree, stack overview
- `detection-rules.md` — 14 detection areas for project state classification
- `aws-setup.md` — AWS Bedrock + IAM profile configuration
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/skills/premium-mobile/SKILL.md
git commit -m "feat: write premium-mobile router SKILL.md for v1 Expo edition"
```

---

### Task 3: Create expo-strategy.md

**Files:**
- Create: `plugins/premium-mobile/references/expo-strategy.md`

- [ ] **Step 1: Create references directory and write strategy doc**

```bash
mkdir -p plugins/premium-mobile/references
```

```markdown
# Expo Strategy — Greenfield vs Brownfield

## Decision Tree

```
New app or existing native app?

├── Greenfield (new app)
│   Use: full -> init -> configure -> native-module? -> create -> paywall -> audit
│   - Expo SDK 54+ (New Architecture)
│   - Expo Router (file-based routing)
│   - EAS (builds, signing, submission)
│   - Unistyles (design tokens, themes, variants)
│   - Zustand (state management)
│   - RevenueCat (IAP)
│   - @expo/ui swift-ui (Liquid Glass on iOS)
│   - @expo/ui jetpack-compose (Material 3 on Android)
│
└── Brownfield (existing native iOS or Android app)
    Use: brownfield -> init -> native-module -> create -> audit
    - brownfield: audit native app, catalog features, plan extraction
    - init: create Expo shell alongside native code
    - native-module: extract native features into Expo Modules
    - create: migrate UI incrementally (Expo Router + RN)
    - audit: verify migration quality
```

## Stack Map

| Concern | Greenfield | Brownfield (migrated) |
|---------|-----------|----------------------|
| Build | EAS (`eas build`) | EAS + Xcode/Android Studio coexistence |
| Navigation | Expo Router (file-based) | Expo Router + native bridges |
| UI | React Native + @expo/ui | RN + @expo/ui + remaining native screens |
| Design | Unistyles (typed themes) | Unistyles + existing native tokens |
| State | Zustand | Zustand + existing native state |
| IAP | RevenueCat | RevenueCat |
| Glass/M3 | @expo/ui swift-ui / jetpack-compose | @expo/ui + existing native |
| Platform APIs | Expo Modules API | Expo Modules API (wrapping existing) |
| Fonts | expo-font | expo-font |
| Animations | react-native-reanimated | reanimated + native animations |
| Notifications | expo-notifications | expo-notifications + existing push |
| CI/CD | EAS Submit | EAS Submit + existing CI |

## Prerequisites

- Node.js 20+, Expo CLI, EAS CLI
- Xcode 26+ (iOS), Android Studio (Android)
- Apple Developer account, Google Play Console account
- premium-core plugin, Axiom plugin

## Skills to Install (Hybrid Strategy)

| Skill | Purpose | Command |
|-------|---------|---------|
| expo-dev-client | Custom dev builds with native modules | `/find-skills expo dev client` |
| expo-module | Expo Modules API authoring | `/find-skills expo module` |
| expo-deployment | EAS build/submit/update workflows | `/find-skills expo deployment` |
| expo-ui-swiftui | @expo/ui SwiftUI interop | `/find-skills expo ui swiftui` |
| expo-ui-jetpack-compose | @expo/ui Jetpack Compose interop | `/find-skills expo ui jetpack compose` |

premium-mobile references these but does not duplicate their instructions. It provides the orchestrator layer.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/expo-strategy.md
git commit -m "feat: add expo-strategy.md — greenfield vs brownfield decision tree"
```

---

### Task 4: Create commands/mobile.md

**Files:**
- Create: `plugins/premium-mobile/commands/mobile.md`

- [ ] **Step 1: Create commands directory and write command file**

```bash
mkdir -p plugins/premium-mobile/commands
```

```markdown
---
description: Build or improve an iOS 26+ and/or Android app with the premium Expo stack (Expo SDK 54+, Expo Router, EAS, RevenueCat, @expo/ui, Unistyles, Zustand). Pass a sub-command: init, configure, create, refactor, audit, brownfield, native-module, paywall, or run without args for guided selection.
---

# Premium Mobile v1 (Expo)

Invoke the **premium-mobile** skill with these arguments: $ARGUMENTS

Sub-commands:
- `init` — scaffold a new Expo app with EAS, Unistyles, RevenueCat, and the full stack
- `configure` — configure EAS build profiles, signing, app.json
- `create` — create features and screens following Expo/RN patterns
- `refactor` — refactor existing Expo/RN code to premium-stack conventions
- `audit` — comprehensive code quality and architecture audit
- `brownfield` — extract native iOS/Android app into Expo Modules + Expo shell
- `native-module` — author an Expo Module (Swift/Kotlin -> JS bridge)
- `paywall` — set up RevenueCat subscriptions end-to-end
- `full` — full orchestrator: detect -> init -> configure -> create -> audit

If no argument is given, presents a guided sub-command selection menu.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/commands/mobile.md
git commit -m "feat: add mobile command for premium-mobile v1"
```

---

### Task 5: Write init.md

**Files:**
- Create: `plugins/premium-mobile/references/init.md`

- [ ] **Step 1: Write the init reference doc with complete workflow**

```markdown
# Expo Init

Scaffold missing infrastructure. Detection-first: only creates what doesn't exist.

## Step 1: Detection

Scan using `references/detection-rules.md`. Filter to areas with status ✗ missing.

Present findings and ask: "Init all missing? Or pick areas."

## Step 2: Create Expo Project

```bash
npx create-expo-app@latest . --template blank-typescript
```

## Step 3: Install Dependencies

```bash
npx expo install expo-router expo-linking expo-constants expo-status-bar
npx expo install react-native-screens react-native-safe-area-context
npx expo install react-native-gesture-handler react-native-reanimated
npx expo install zustand react-native-unistyles react-native-revenuecat
```

## Step 4: Configure Expo Router

In `app.json`, set scheme and add expo-router plugin:

```json
{
  "expo": {
    "scheme": "myapp",
    "plugins": ["expo-router"],
    "experiments": { "typedRoutes": true },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.example.myapp",
      "deploymentTarget": "26.0"
    }
  }
}
```

## Step 5: Create Entry Layout

**app/_layout.tsx:**

```tsx
import { UnistylesProvider } from 'react-native-unistyles';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <UnistylesProvider>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
      </Stack>
    </UnistylesProvider>
  );
}
```

**app/(tabs)/_layout.tsx:**

```tsx
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}
```

**app/(tabs)/index.tsx:**

```tsx
import { View, Text } from 'react-native';
import { useStyles } from 'react-native-unistyles';
import { stylesheet } from '@/lib/theme';

export default function HomeScreen() {
  const { styles } = useStyles(stylesheet);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome</Text>
    </View>
  );
}
```

## Step 6: Unistyles Setup

**lib/theme/tokens.ts:**

```ts
import { UnistylesRegistry } from 'react-native-unistyles';
import type { UnistylesThemes } from 'react-native-unistyles';

export const lightTheme = {
  colors: {
    background: '#ffffff',
    foreground: '#0a0a0a',
    primary: '#3b82f6',
    secondary: '#6366f1',
    muted: '#f3f4f6',
    accent: '#f59e0b',
    surface: '#ffffff',
    border: '#e5e7eb',
    destructive: '#ef4444',
  },
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48 },
  radii: { sm: 6, md: 12, lg: 20, full: 9999 },
  fonts: {
    sans: 'System',
    mono: 'Menlo',
    sizes: { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, hero: 48 },
    weights: { normal: '400' as const, medium: '500' as const, semibold: '600' as const, bold: '700' as const },
  },
} as const;

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    background: '#0a0a0a',
    foreground: '#fafafa',
    primary: '#60a5fa',
    secondary: '#818cf8',
    muted: '#1f2937',
    surface: '#18181b',
    border: '#27272a',
  },
} as const;

type AppThemes = UnistylesThemes<{ light: typeof lightTheme; dark: typeof darkTheme }>;

declare module 'react-native-unistyles' {
  export interface UnistylesThemes extends AppThemes {}
}

UnistylesRegistry.addThemes({
  light: lightTheme,
  dark: darkTheme,
}).addConfig({
  adaptiveThemes: true,
  initialTheme: 'light',
});
```

**lib/theme/index.ts:**

```ts
export { lightTheme, darkTheme } from './tokens';
export { stylesheet } from './stylesheet';
```

**lib/theme/stylesheet.ts:**

```ts
import { createStyleSheet } from 'react-native-unistyles';

export const stylesheet = createStyleSheet((theme) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    padding: theme.spacing.md,
  },
  title: {
    fontFamily: theme.fonts.sans,
    fontSize: theme.fonts.sizes['2xl'],
    fontWeight: theme.fonts.weights.bold,
    color: theme.colors.foreground,
  },
}));
```

## Step 7: RevenueCat Setup

**lib/revenuecat.ts:**

```ts
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL } from 'react-native-revenuecat';

const API_KEYS = {
  ios: process.env.EXPO_PUBLIC_RC_IOS_API_KEY ?? '',
  android: process.env.EXPO_PUBLIC_RC_ANDROID_API_KEY ?? '',
};

export function configureRevenueCat() {
  const apiKey = Platform.select(API_KEYS);
  if (!apiKey) {
    console.warn('RevenueCat API key not configured for this platform');
    return;
  }
  Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey, entitlementVerificationMode: 'INFORMATIONAL' });
}

export async function getOfferings() { return Purchases.getOfferings(); }
export async function getCustomerInfo() { return Purchases.getCustomerInfo(); }
export async function purchasePackage(pkg: PurchasesPackage) {
  const { customerInfo } = await Purchases.purchasePackage(pkg);
  return customerInfo;
}
export async function restorePurchases() { return Purchases.restorePurchases(); }
```

**lib/stores/useRevenueCatStore.ts:**

```ts
import { create } from 'zustand';
import Purchases, { type CustomerInfo, type PurchasesOfferings } from 'react-native-revenuecat';

interface RevenueCatState {
  customerInfo: CustomerInfo | null;
  offerings: PurchasesOfferings | null;
  isReady: boolean;
  refresh: () => Promise<void>;
}

export const useRevenueCatStore = create<RevenueCatState>((set) => ({
  customerInfo: null,
  offerings: null,
  isReady: false,
  refresh: async () => {
    const [customerInfo, offerings] = await Promise.all([
      Purchases.getCustomerInfo(),
      Purchases.getOfferings(),
    ]);
    set({ customerInfo, offerings, isReady: true });
  },
}));
```

## Step 8: EAS Setup

```bash
eas init
```

Configure `eas.json`:

```json
{
  "cli": { "version": ">= 14.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal"
    },
    "preview": {
      "distribution": "internal"
    },
    "production": {
      "autoIncrement": true
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "${EXPO_APPLE_ID}",
        "ascAppId": "${EXPO_ASC_APP_ID}",
        "appleTeamId": "${EXPO_APPLE_TEAM_ID}"
      }
    }
  }
}
```

## Step 9: CLAUDE.md

If no CLAUDE.md exists or build commands section missing:

```markdown
## Build Commands
- Start dev: `npx expo start --ios`
- Build dev client: `eas build --profile development --platform ios`
- Build production: `eas build --profile production --platform ios`
- Submit: `eas submit --platform ios --profile production`
- Test: `npx expo test`
- Lint: `npx expo lint`

## Architecture
- Framework: Expo SDK 54+ with Expo Router (file-based routing)
- State: Zustand stores in `lib/stores/`
- Design: Unistyles with typed themes in `lib/theme/tokens.ts`
- IAP: RevenueCat via `react-native-revenuecat`
- Native: Expo Modules API for platform features
```

## Step 10: Verify

```bash
npx expo start --ios
```

Must launch in simulator without errors.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/init.md
git commit -m "feat: write init.md — Expo scaffold with Unistyles + RevenueCat"
```

---

### Task 6: Write configure.md

**Files:**
- Create: `plugins/premium-mobile/references/configure.md`

- [ ] **Step 1: Write the configure reference doc**

```markdown
# Expo Configure

EAS build configuration, signing, app.json settings. Detection-first.

## Step 1: Detection

Check: `eas.json` exists, `eas credentials` works, `app.json` has required fields.

Present findings and ask: "Configure all missing? Or pick areas."

## Step 2: EAS Build Configuration

```bash
eas init
```

Replace `eas.json`:

```json
{
  "cli": { "version": ">= 14.0.0" },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "env": { "EXPO_PUBLIC_ENV": "development" }
    },
    "preview": {
      "distribution": "internal",
      "env": { "EXPO_PUBLIC_ENV": "preview" }
    },
    "production": {
      "autoIncrement": true,
      "env": { "EXPO_PUBLIC_ENV": "production" }
    }
  },
  "submit": {
    "production": {
      "ios": {
        "appleId": "${EXPO_APPLE_ID}",
        "ascAppId": "${EXPO_ASC_APP_ID}",
        "appleTeamId": "${EXPO_APPLE_TEAM_ID}"
      },
      "android": {
        "serviceAccountKeyPath": "${EXPO_ANDROID_SERVICE_ACCOUNT_KEY}"
      }
    }
  }
}
```

## Step 3: Signing

```bash
eas credentials
```

Follow prompts: select iOS bundle identifier, choose "Managed" for EAS to handle provisioning.

For Android: upload keystore or let EAS manage it.

## Step 4: app.json Required Fields

```json
{
  "expo": {
    "name": "MyApp",
    "slug": "my-app",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "scheme": "myapp",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.example.myapp",
      "deploymentTarget": "26.0",
      "infoPlist": { "UIRequiresFullscreen": false }
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "package": "com.example.myapp"
    },
    "plugins": ["expo-router", "react-native-revenuecat"],
    "experiments": { "typedRoutes": true }
  }
}
```

## Step 5: Environment Variables

Create `.env.example`:

```bash
EXPO_PUBLIC_RC_IOS_API_KEY=your_revenuecat_apple_api_key
EXPO_PUBLIC_RC_ANDROID_API_KEY=your_revenuecat_google_api_key
EXPO_PUBLIC_ENV=development
EXPO_APPLE_ID=user@example.com
EXPO_ASC_APP_ID=1234567890
EXPO_APPLE_TEAM_ID=ABCDEF1234
```

Real values in `.env.local` (gitignored). For CI: `eas secret:create`.

## Step 6: Verify

```bash
eas build:configure
```

Must configure without errors.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/configure.md
git commit -m "feat: write configure.md — EAS build configs, signing, app.json"
```

---

### Task 7: Write create.md

**Files:**
- Create: `plugins/premium-mobile/references/create.md`

- [ ] **Step 1: Write the create reference doc with component code**

```markdown
# Expo Create

Visual strategy, Unistyles design system, Expo Router screens, components, paywall UI.

## Step 1: Visual Strategy

Read `references/visual-strategies.md`. Present 3-4 style directions. Record choice to `.premium/design/visual-strategy.md`.

## Step 2: Design System (Unistyles)

Update `lib/theme/tokens.ts` with chosen palette:

```ts
// lib/theme/tokens.ts — replace starter tokens with branded palette
export const lightTheme = {
  colors: {
    background: '#faf9f6',
    foreground: '#1a1a1a',
    primary: '#2563eb',
    secondary: '#7c3aed',
    muted: '#f3f4f6',
    accent: '#f59e0b',
    surface: '#ffffff',
    border: '#e5e7eb',
    destructive: '#dc2626',
    mutedForeground: '#6b7280',
  },
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, '2xl': 48, '3xl': 64 },
  radii: { none: 0, sm: 6, md: 12, lg: 20, xl: 28, full: 9999 },
  fonts: {
    sans: 'System',
    serif: 'Georgia',
    mono: 'Menlo',
    sizes: { xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24, '3xl': 30, '4xl': 36, hero: 48 },
    weights: {
      normal: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
  },
} as const;

export const darkTheme = {
  ...lightTheme,
  colors: {
    ...lightTheme.colors,
    background: '#0c0a09',
    foreground: '#faf9f6',
    primary: '#3b82f6',
    secondary: '#8b5cf6',
    muted: '#1c1917',
    surface: '#18181b',
    border: '#27272a',
    mutedForeground: '#a1a1aa',
  },
} as const;
```

## Step 3: Premium Components

**components/ui/Button.tsx:**

```tsx
import { Pressable, Text } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  disabled?: boolean;
  onPress: () => void;
}

const buttonStyles = createStyleSheet((theme) => ({
  base: {
    borderRadius: theme.radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sm: { paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  md: { paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm },
  lg: { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md },
  primary: { backgroundColor: theme.colors.primary },
  secondary: { backgroundColor: theme.colors.secondary },
  outline: { borderWidth: 1, borderColor: theme.colors.border },
  ghost: {},
  disabled: { opacity: 0.5 },
  text: { fontFamily: theme.fonts.sans, fontWeight: theme.fonts.weights.semibold },
  textSm: { fontSize: theme.fonts.sizes.sm },
  textMd: { fontSize: theme.fonts.sizes.base },
  textLg: { fontSize: theme.fonts.sizes.lg },
  textPrimary: { color: '#ffffff' },
  textSecondary: { color: '#ffffff' },
  textOutline: { color: theme.colors.foreground },
  textGhost: { color: theme.colors.foreground },
}));

export function Button({ variant = 'primary', size = 'md', label, disabled, onPress }: ButtonProps) {
  const { styles } = useStyles(buttonStyles);
  return (
    <Pressable
      style={[
        styles.base,
        styles[size],
        styles[variant],
        disabled && styles.disabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.text, styles[`text${size === 'sm' ? 'Sm' : size === 'md' ? 'Md' : 'Lg'}` as keyof typeof styles], styles[`text${variant.charAt(0).toUpperCase() + variant.slice(1)}` as keyof typeof styles]]}>
        {label}
      </Text>
    </Pressable>
  );
}
```

**components/ui/SurfaceCard.tsx:**

```tsx
import { View } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';

type CardVariant = 'elevated' | 'outlined' | 'glass';

interface SurfaceCardProps {
  variant?: CardVariant;
  style?: any;
  children: React.ReactNode;
}

const cardStyles = createStyleSheet((theme) => ({
  base: { borderRadius: theme.radii.lg, padding: theme.spacing.md },
  elevated: {
    backgroundColor: theme.colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  outlined: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  glass: {
    backgroundColor: theme.colors.surface + 'CC',
  },
}));

export function SurfaceCard({ variant = 'elevated', style, children }: SurfaceCardProps) {
  const { styles } = useStyles(cardStyles);
  return (
    <View style={[styles.base, styles[variant], style]}>
      {children}
    </View>
  );
}
```

**components/ui/GlassView.tsx:**

```tsx
import { Platform } from 'react-native';
import { SwiftUIView } from '@expo/ui/swift-ui';
import { View } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';

interface GlassViewProps {
  intensity?: number;
  children: React.ReactNode;
}

const glassStyles = createStyleSheet((theme) => ({
  fallback: {
    backgroundColor: theme.colors.surface + 'B3',
    borderRadius: theme.radii.lg,
  },
}));

export function GlassView({ intensity = 0.8, children }: GlassViewProps) {
  const { styles } = useStyles(glassStyles);

  if (Platform.OS !== 'ios') {
    return <View style={styles.fallback}>{children}</View>;
  }

  return (
    <SwiftUIView
      swiftUI={`
        ZStack {
          GlassEffectView(intensity: ${intensity})
          ContentView()
        }
      `}
    >
      {children}
    </SwiftUIView>
  );
}
```

## Step 4: Tab Bar Icons

Use `@expo/vector-icons` (bundled):

```tsx
import { Ionicons } from '@expo/vector-icons';

// In app/(tabs)/_layout.tsx:
<Tabs.Screen
  name="index"
  options={{
    title: 'Home',
    tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
  }}
/>
```

## Step 5: Liquid Glass Chrome on iOS 26

In `app/(tabs)/_layout.tsx`:

```tsx
<Tabs
  screenOptions={{
    tabBarStyle: Platform.OS === 'ios' && parseInt(Platform.Version as string, 10) >= 26
      ? {
          position: 'absolute',
          bottom: 20,
          left: 20,
          right: 20,
          borderRadius: 20,
          backgroundColor: 'transparent',
        }
      : undefined,
  }}
>
```

Full glass chrome (toolbar, nav bar) via `@expo/ui` swift-ui. See `references/expo-strategy.md`.

## Step 6: Verify

```bash
npx expo start --ios
```

Confirm: design tokens render, components handle light/dark, glass effects appear on iOS 26 sim.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/create.md
git commit -m "feat: write create.md — Unistyles design system, components, Liquid Glass"
```

---

### Task 8: Write detection-rules.md

**Files:**
- Create: `plugins/premium-mobile/references/detection-rules.md`

- [ ] **Step 1: Write detection rules for Expo projects**

```markdown
# Mobile Detection Rules (Expo)

Detection signals for each area. Used by all verb skills.

## How to Use

For each area, run the glob/grep patterns. Classify as:
- ✗ Missing — primary signals not found
- ⚠ Needs Work — primary found but quality fails
- ✓ Good — primary + quality pass

## Area: infra

**Primary:** `glob **/app.json`, `glob **/app/_layout.tsx`, `glob **/package.json`
**Quality:** `npx expo start --ios` succeeds, `grep "expo-router" **/app.json`
- ✗ No `app.json` AND no `package.json`
- ⚠ `package.json` exists but no `app.json`; OR Expo exists but build fails
- ✓ `npx expo start --ios` succeeds

## Area: project-config

**Primary:** `glob **/CLAUDE.md`
**Quality:** CLAUDE.md contains Expo build commands, mentions Expo Router + EAS
- ✗ No CLAUDE.md
- ⚠ CLAUDE.md exists but missing build commands or architecture
- ✓ CLAUDE.md + build commands + architecture + conventions

## Area: architecture

**Primary:** `grep "zustand" **/package.json`, `glob **/lib/stores/*.ts`, `grep "expo-router" **/app.json`
**Quality:** Stores focused (one concern per file), selectors used, logic in stores not views
- ✗ No state management, logic in components
- ⚠ Some stores but inconsistent; mixed patterns
- ✓ Zustand stores consistent, logic separated from views, Expo Router typed routes

## Area: design-tokens

**Primary:** `glob **/lib/theme/tokens.ts`, `grep "react-native-unistyles" **/package.json`
**Quality:** Typed light/dark themes, spacing/radii/font tokens, platform-specific values
- ✗ No Unistyles config, no theme tokens
- ⚠ Unistyles installed but only defaults; missing custom tokens
- ✓ Full token system with light/dark, custom colors, spacing scale

## Area: components

**Primary:** `glob **/components/ui/*.tsx`
**Quality:** SurfaceCard/Button/GlassView with variant props, disabled/active states
- ✗ No shared component library
- ⚠ Some components but inconsistent API or missing variants
- ✓ Premium component library with variants, states, both color schemes

## Area: typography

**Primary:** `grep "fonts" **/lib/theme/tokens.ts`
**Quality:** Custom fonts via expo-font, tokens used consistently
- ✗ No typography tokens
- ⚠ Tokens defined but not consistently applied
- ✓ Custom fonts loaded, tokens used throughout

## Area: monetization

**Primary:** `grep "react-native-revenuecat" **/package.json`, `glob **/lib/revenuecat.ts`, `glob **/lib/stores/useRevenueCatStore.ts`
**Quality:** API keys via env vars, purchase/restore flows, entitlement guards
- ✗ No RevenueCat or IAP setup
- ⚠ RevenueCat installed but not configured; or missing store
- ✓ RevenueCat configured, store built, purchase/restore flows working

## Area: notifications

**Primary:** `grep "expo-notifications" **/package.json`
**Quality:** Notification listeners registered, permission flow, routing on tap
- ✗ No notification setup
- ⚠ expo-notifications installed but no handlers
- ✓ Listeners, permission flow, routing on tap

## Area: security

**Primary:** `grep "EXPO_PUBLIC_" **/.env*`
**Quality:** `.env.local` in `.gitignore`, no hardcoded API keys
- ✗ Secrets hardcoded in source
- ⚠ Some env vars but others hardcoded
- ✓ All secrets in env vars, .env.local gitignored

## Area: observability

**Primary:** `grep "@sentry/react-native" **/package.json`
**Quality:** `Sentry.init` called, error boundary, source maps in EAS builds
- ✗ No Sentry
- ⚠ Sentry installed but not initialized
- ✓ Sentry with tracing, error boundary, source maps

## Area: ios26-modernization

**Primary:** `grep "deploymentTarget.*26" **/app.json`, `grep "@expo/ui/swift-ui" **/package.json`
**Quality:** Liquid Glass used, iPad multitasking (UIRequiresFullscreen: false)
- ✗ Deployment target < 26, no native interop
- ⚠ iOS 26 target but no Liquid Glass or native features
- ✓ iOS 26, Liquid Glass via @expo/ui, iPad multitasking

## Area: platform-integration

**Primary:** `grep "expo-linking" **/package.json`, `grep "scheme" **/app.json`
**Quality:** Deep link handlers, URL routing on link
- ✗ No deep links, no URL scheme
- ⚠ URL scheme configured but no handlers
- ✓ Deep linking configured, URL scheme set, handlers in place

## Area: testing

**Primary:** `glob **/__tests__/**`
**Quality:** `@testing-library/react-native` used, coverage ≥ 80%
- ✗ No tests
- ⚠ Some tests but coverage < 80%
- ✓ Tests exist, coverage ≥ 80%
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/detection-rules.md
git commit -m "feat: write detection-rules.md — 14-area Expo project classification"
```

---

### Task 9: Write brownfield-extraction.md

**Files:**
- Create: `plugins/premium-mobile/references/brownfield-extraction.md`

- [ ] **Step 1: Write brownfield extraction reference**

```markdown
# Brownfield Extraction — Native to Expo

Extract existing native iOS/Android app into Expo Modules + Expo shell. Incremental migration.

## Decision: Full Extract vs Incremental

| App Size | Strategy |
|----------|----------|
| Small (< 20 screens, few native SDKs) | Full extract: Expo Modules for all native, rewrite UI in Expo Router |
| Medium (20-50 screens) | Incremental: most-used features first, complex screens stay native |
| Large (50+ screens) | Incremental: new features in Expo, migrate existing as needed |

## Phase 1: Audit Native App

Catalog every platform feature:

```
Feature              | Framework      | Classify as     | Priority
─────────────────────|----------------|─────────────────|──────────
StoreKit IAP         | StoreKit 2     | Replace w/ RevenueCat | High
Push notifications   | UNNotificationCenter | Replace w/ expo-notifications | High
HealthKit            | HealthKit      | Expo Module     | Medium
Camera               | AVFoundation   | Use expo-camera | Low
WidgetKit            | WidgetKit      | Keep native     | Low
Live Activities      | ActivityKit    | Keep native     | Low
```

Classification:
- **Replace**: Use Expo or community package
- **Expo Module**: Wrap in Expo Modules API
- **Keep Native**: Too complex or platform-specific
- **Rewrite**: Redundant in RN (e.g., custom networking)

## Phase 2: Create Expo Modules

For each "Expo Module" feature:

```bash
npx create-expo-module my-ios-healthkit --platform ios
```

**ios/MyIosHealthkitModule.swift:**

```swift
import ExpoModulesCore
import HealthKit

public class MyIosHealthkitModule: Module {
  private let healthStore = HKHealthStore()

  public func definition() -> ModuleDefinition {
    Name("MyIosHealthkit")

    AsyncFunction("requestAuthorization") { (types: [String], promise: Promise) in
      var hkTypes = Set<HKObjectType>()
      for type in types {
        if let identifier = HKQuantityTypeIdentifier(rawValue: type) {
          hkTypes.insert(HKQuantityType(identifier))
        }
      }
      healthStore.requestAuthorization(toShare: nil, read: hkTypes) { success, error in
        if let error = error {
          promise.reject("HEALTHKIT_ERR", error.localizedDescription)
        } else {
          promise.resolve(success)
        }
      }
    }
  }
}
```

**src/index.ts:**

```ts
import { requireNativeModule } from 'expo-modules-core';
const MyIosHealthkit = requireNativeModule('MyIosHealthkit');
export async function requestAuthorization(types: string[]): Promise<boolean> {
  return MyIosHealthkit.requestAuthorization(types);
}
```

## Phase 3: Create Expo Shell

1. Init Expo project at `expo/` inside native repo
2. Configure `app.json` with native bundle identifier
3. Install `expo-dev-client`
4. Create dev build including Expo + native code
5. Wire native screens: `navigationController.pushViewController(expoView)`

## Phase 4: Incremental UI Migration

Start with low-risk screens (Settings, Profile, static content).

Pattern for each screen:
1. Create Expo Router route in `app/`
2. Rebuild UI in RN + Unistyles
3. Wire data via Zustand store (or bridge to existing native data layer)
4. Test in dev client
5. Remove native screen

## Phase 5: Verify

After each migration increment:

```bash
eas build --profile development --platform ios
```

Checklist:
- [ ] Migrated screen matches native look/feel
- [ ] Native screens still work
- [ ] Navigation between native and Expo screens seamless
- [ ] Deep links resolve correctly
- [ ] Push notifications still work
- [ ] IAP flows work (via RevenueCat)

Run `/premium-mobile audit` after each phase.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/brownfield-extraction.md
git commit -m "feat: write brownfield-extraction.md — native to Expo migration workflow"
```

---

### Task 10: Write native-module-authoring.md

**Files:**
- Create: `plugins/premium-mobile/references/native-module-authoring.md`

- [ ] **Step 1: Write native module authoring reference**

```markdown
# Native Module Authoring — Expo Modules API

Author Expo Modules for platform APIs. Swift/Kotlin -> JS via Expo Modules API. New Architecture compatible by default.

## When to Write a Module

**Write when:** no existing Expo package covers the API, platform API has no community RN library, need fine-grained control, or existing native code needs JS exposure.

**Don't write when:** `expo-*` package exists (expo-camera, expo-notifications), well-maintained RN library exists (react-native-maps), feature can be implemented purely in JS.

## Scaffold

```bash
npx create-expo-module@latest my-module-name
```

Select target platform(s).

## Module Structure

```
my-module-name/
├── ios/MyModuleNameModule.swift    # Swift
├── android/...                      # Kotlin (if Android)
├── src/index.ts                     # JS entry
├── expo-module.config.json
└── package.json
```

## Swift Implementation

```swift
import ExpoModulesCore

public class MyModuleNameModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MyModuleName")
    Constants(["PI": Double.pi])

    Function("add") { (a: Int, b: Int) -> Int in
      return a + b
    }

    AsyncFunction("fetchData") { (url: String, promise: Promise) in
      Task {
        do {
          let (data, _) = try await URLSession.shared.data(from: URL(string: url)!)
          let json = try JSONSerialization.jsonObject(with: data)
          promise.resolve(json)
        } catch {
          promise.reject("NETWORK_ERR", error.localizedDescription, error)
        }
      }
    }

    Events("onValueChanged")
    OnCreate { /* start observing */ }
    OnDestroy { /* stop observing */ }
  }
}
```

## TypeScript Interface

```ts
import { requireNativeModule, EventEmitter } from 'expo-modules-core';
import type { Subscription } from 'expo-modules-core';

const MyModule = requireNativeModule('MyModuleName');
export const PI: number = MyModule.PI;
export function add(a: number, b: number): number { return MyModule.add(a, b); }
export async function fetchData(url: string): Promise<unknown> { return MyModule.fetchData(url); }

const emitter = new EventEmitter(MyModule);
export function onValueChanged(listener: (value: unknown) => void): Subscription {
  return emitter.addListener('onValueChanged', listener);
}
```

## Error Handling

```swift
AsyncFunction("doWork") { (promise: Promise) in
  do {
    let result = try performWork()
    promise.resolve(result)
  } catch MyError.invalidInput {
    promise.reject("INVALID_INPUT", "The input was malformed")
  } catch {
    promise.reject("UNKNOWN", error.localizedDescription, error)
  }
}
```

```ts
try {
  const result = await MyModule.doWork();
} catch (error: any) {
  switch (error.code) {
    case 'INVALID_INPUT': /* handle */ break;
    default: /* handle unknown */;
  }
}
```

## Complex Data: Record Protocol

```swift
struct UserRecord: Record {
  @Field var id: String
  @Field var name: String
  @Field var createdAt: Double
}

AsyncFunction("getUserTyped") { (userId: String) -> UserRecord in
  return UserRecord(id: userId, name: "Alice", createdAt: Date().timeIntervalSince1970 * 1000)
}
```

## Thread Safety

- `Function` (sync) — JS thread, keep fast
- `AsyncFunction` — module serial queue, safe for long work
- UI updates: `DispatchQueue.main.async { ... }`

## Platform-Specific Code

```swift
#if os(iOS)
import UIKit
#endif
```

## Registration

In consuming app's `app.json`: no explicit config plugin needed if module uses `expo-module.config.json` with autolinking.

## Local Development

```bash
npm install ../path/to/my-module-name
```

## Testing

- XCTest for Swift module logic
- Dev client integration test: `eas build --profile development --platform ios`
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/native-module-authoring.md
git commit -m "feat: write native-module-authoring.md — Expo Modules API guide"
```

---

### Task 11: Write paywall-orchestrator.md

**Files:**
- Create: `plugins/premium-mobile/references/paywall-orchestrator.md`

- [ ] **Step 1: Write paywall orchestrator with RevenueCat**

```markdown
# Paywall & Subscription Orchestrator (RevenueCat)

End-to-end: pricing strategy -> RevenueCat setup -> paywall UI -> screenshots -> submit.

## Prerequisites

- RevenueCat account with Apple/Google API keys
- `EXPO_PUBLIC_RC_IOS_API_KEY` and `EXPO_PUBLIC_RC_ANDROID_API_KEY` in `.env.local`
- EAS configured
- marketing-skills plugin enabled

## Phase 1: Pricing Strategy

Delegate to `/pricing-strategy` and `/paywall-upgrade-cro` from marketing-skills.
Record to `.premium/monetization/pricing.md`.

## Phase 2: RevenueCat Setup

1. https://app.revenuecat.com -> create entitlements (e.g., `premium`)
2. Create products matching App Store Connect / Play Console products
3. Create offerings (e.g., `default` with monthly/annual packages)
4. RevenueCat auto-syncs products from ASC/Play Console

## Phase 3: Paywall Store

**lib/stores/usePaywallStore.ts:**

```ts
import { create } from 'zustand';
import Purchases, { type PurchasesPackage, type PurchasesOfferings, type CustomerInfo } from 'react-native-revenuecat';

interface PaywallState {
  offerings: PurchasesOfferings | null;
  selectedPackage: PurchasesPackage | null;
  isPurchasing: boolean;
  error: string | null;
  loadOfferings: () => Promise<void>;
  selectPackage: (pkg: PurchasesPackage) => void;
  purchase: () => Promise<CustomerInfo | null>;
  restore: () => Promise<CustomerInfo | null>;
}

export const usePaywallStore = create<PaywallState>((set, get) => ({
  offerings: null,
  selectedPackage: null,
  isPurchasing: false,
  error: null,
  loadOfferings: async () => {
    try {
      const offerings = await Purchases.getOfferings();
      const current = offerings.current;
      set({ offerings, selectedPackage: current?.availablePackages[0] ?? null });
    } catch (e: any) { set({ error: e.message }); }
  },
  selectPackage: (pkg) => set({ selectedPackage: pkg }),
  purchase: async () => {
    const { selectedPackage } = get();
    if (!selectedPackage) return null;
    set({ isPurchasing: true, error: null });
    try {
      const { customerInfo } = await Purchases.purchasePackage(selectedPackage);
      set({ isPurchasing: false });
      return customerInfo;
    } catch (e: any) {
      if (!e.userCancelled) set({ error: e.message });
      set({ isPurchasing: false });
      return null;
    }
  },
  restore: async () => {
    set({ isPurchasing: true, error: null });
    try {
      const customerInfo = await Purchases.restorePurchases();
      set({ isPurchasing: false });
      return customerInfo;
    } catch (e: any) { set({ error: e.message, isPurchasing: false }); return null; }
  },
}));
```

## Phase 4: Paywall Screen

**app/paywall.tsx:**

```tsx
import { useEffect } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';
import { usePaywallStore } from '@/lib/stores/usePaywallStore';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Button } from '@/components/ui/Button';

const styles = createStyleSheet((theme) => ({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing['3xl'], paddingBottom: theme.spacing.xl, alignItems: 'center' },
  title: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes['3xl'], fontWeight: theme.fonts.weights.bold, color: theme.colors.foreground, textAlign: 'center' },
  subtitle: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes.base, color: theme.colors.mutedForeground, marginTop: theme.spacing.sm, textAlign: 'center' },
  card: { marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.sm },
  selected: { borderWidth: 2, borderColor: theme.colors.primary },
  cardTitle: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes.lg, fontWeight: theme.fonts.weights.semibold, color: theme.colors.foreground },
  cardPrice: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes['2xl'], fontWeight: theme.fonts.weights.bold, color: theme.colors.foreground, marginTop: theme.spacing.xs },
  actions: { paddingHorizontal: theme.spacing.md, gap: theme.spacing.sm },
  error: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes.sm, color: theme.colors.destructive, textAlign: 'center', marginHorizontal: theme.spacing.md, marginBottom: theme.spacing.md },
}));

export default function PaywallScreen() {
  const { styles: s } = useStyles(styles);
  const { offerings, selectedPackage, isPurchasing, error, loadOfferings, selectPackage, purchase, restore } = usePaywallStore();

  useEffect(() => { loadOfferings(); }, []);

  const current = offerings?.current;

  return (
    <ScrollView style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>Unlock Premium</Text>
        <Text style={s.subtitle}>Get unlimited access to all features</Text>
      </View>

      {current?.availablePackages.map((pkg) => (
        <Pressable key={pkg.identifier} onPress={() => selectPackage(pkg)} style={s.card}>
          <SurfaceCard variant={selectedPackage?.identifier === pkg.identifier ? 'outlined' : 'elevated'}>
            <Text style={s.cardTitle}>{pkg.product.title}</Text>
            <Text style={s.cardPrice}>
              {pkg.product.priceString}
              <Text style={{ fontFamily: 'System', fontSize: 14, fontWeight: '400', color: '#6b7280' }}>
                /{pkg.product.subscriptionPeriod?.unit?.toLowerCase() ?? 'period'}
              </Text>
            </Text>
          </SurfaceCard>
        </Pressable>
      ))}

      {error && <Text style={s.error}>{error}</Text>}

      <View style={s.actions}>
        <Button label={isPurchasing ? 'Processing...' : 'Subscribe'} onPress={purchase} disabled={isPurchasing || !selectedPackage} />
        <Button variant="ghost" label="Restore Purchases" onPress={restore} disabled={isPurchasing} />
      </View>
    </ScrollView>
  );
}
```

## Phase 5: Entitlement Guard

**components/EntitlementGuard.tsx:**

```tsx
import { useRevenueCatStore } from '@/lib/stores/useRevenueCatStore';
import { router } from 'expo-router';
import { View, Text } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';
import { Button } from './Button';

const guardStyles = createStyleSheet((theme) => ({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: theme.spacing.md, padding: theme.spacing.xl },
  title: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes.xl, fontWeight: theme.fonts.weights.bold, color: theme.colors.foreground, textAlign: 'center' },
  subtitle: { fontFamily: theme.fonts.sans, fontSize: theme.fonts.sizes.base, color: theme.colors.mutedForeground, textAlign: 'center' },
}));

interface EntitlementGuardProps {
  entitlement: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function EntitlementGuard({ entitlement, children, fallback }: EntitlementGuardProps) {
  const { styles } = useStyles(guardStyles);
  const customerInfo = useRevenueCatStore((s) => s.customerInfo);
  const isEntitled = customerInfo?.entitlements.active[entitlement] !== undefined;

  if (isEntitled) return <>{children}</>;
  if (fallback) return <>{fallback}</>;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Premium Feature</Text>
      <Text style={styles.subtitle}>Upgrade to premium to unlock this feature.</Text>
      <Button label="View Plans" onPress={() => router.push('/paywall')} />
    </View>
  );
}
```

## Phase 6: Screenshots & Submit

Screenshots: `references/screenshots-capture.md`.

```bash
eas submit --platform ios --profile production
```
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/paywall-orchestrator.md
git commit -m "feat: write paywall-orchestrator.md — RevenueCat, paywall UI, entitlement guard"
```

---

### Task 12: Write audit.md

**Files:**
- Create: `plugins/premium-mobile/references/audit.md`

- [ ] **Step 1: Write Expo audit reference**

```markdown
# Expo Audit

Platform-specific quality audit for Expo/RN projects.

## Step 0: Product Marketing Context

Check `.agents/product-marketing-context.md`. If missing, invoke `/product-marketing-context`.

## Step 1: Parse Target Area

If user specified area, audit only that. Otherwise, audit all 14 areas.

## Step 2: Run Detection

Use `references/detection-rules.md`. Classify each as ✗, ⚠, or ✓.

## Step 3: Deep Analysis (Axiom)

| Area | Axiom Agent |
|------|------------|
| architecture | axiom:axiom-swiftui-architecture |
| design-tokens | axiom:axiom-design |
| components | axiom:axiom-accessibility |
| monetization | axiom:axiom-payments |
| security | axiom:axiom-security |
| observability | axiom:axiom-build |
| notifications | axiom:axiom-integration |
| ios26-modernization | axiom:axiom-swiftui |

## Step 4: Expo-Specific Checks

```bash
eas build:configure          # Verify eas.json valid
npx expo-doctor              # Catch incompatible deps
npx expo export --platform ios --output-dir .premium/audit/bundle  # Bundle analysis
```

## Step 5: Present Findings Matrix

```
Audit Results for {App Name}
═══════════════════════════

  infra:                ✓ Expo + EAS configured
  architecture:         ✓ Zustand stores, Expo Router
  design-tokens:        ⚠ Missing dark mode tokens
  components:           ✗ No component library
  ...

Priority fixes:
  1. components — Create premium component library
  2. observability — Add Sentry
  3. testing — Add Jest + RN Testing Library
```

## Step 6: Implement Fixes

For each approved area, invoke relevant skill or apply fix using patterns from `expo-strategy.md`.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/audit.md
git commit -m "feat: write audit.md — Expo project audit with 14-area scan"
```

---

### Task 13: Write full.md Orchestrator

**Files:**
- Create: `plugins/premium-mobile/references/full.md`

- [ ] **Step 1: Write full orchestrator**

```markdown
# Expo Full Orchestrator

Chains all verb skills. Detection-first, gates on approval, resumes cleanly.

## Prerequisites

- Node.js 20+, Expo CLI, EAS CLI, Xcode 26+
- expo-dev-client and expo-module skills installed
- marketing-skills, premium-core, Axiom plugins enabled

## Step 0: Detect Project Type

```
New app or existing native?

├── Greenfield -> continue to Step 1
└── Brownfield -> run /premium-mobile brownfield first, then return here
```

## Step 1: Product Marketing Context

Check `.agents/product-marketing-context.md`. If missing, invoke `/product-marketing-context`.

## Step 2: Research

If `.premium/research/` is stale, run `/premium-mobile research`.

## Step 3: Full Detection

Run all 14 areas from `references/detection-rules.md`. Cache to `.premium/detection/status.json`.

Present status matrix with plan:
```
Plan:
  1. init          -> Expo scaffold, Unistyles, RevenueCat, EAS
  2. configure     -> EAS build profiles, signing, env vars
  3. create        -> Visual strategy, design system, components, paywall UI
  4. growth        -> Full CRO sequence (premium-core)
  5. humanize      -> Anti-AI quality pass (premium-core)
  6. screenshots   -> App Store screenshot capture
  7. audit         -> Final verification
```

## Step 4: Init

Run `/premium-mobile init` for ✗ missing items.
**Gate:** `npx expo start --ios` succeeds.

## Step 5: Configure

Run `/premium-mobile configure` for ⚠ items.
**Gate:** `eas build:configure` runs clean.

## Step 6: Create

Run `/premium-mobile create` for ✗ missing creative elements.
**Gate:** User reviews visual output.

## Step 7: Growth

Delegate to `/premium-core growth` (CRO sequence).

## Step 8: Humanize

Delegate to `/premium-core reasoning makeover` (anti-AI quality).

## Step 9: Screenshots

Delegate to `/premium-core screenshots`. Skip if already captured.

## Step 10: Audit

Run `/premium-mobile audit` for final verification.

## Resume Capability

Detection checks actual project state, not progress log. Completed items auto-skip. Orchestrator resumes from where things stand.
```

- [ ] **Step 2: Commit**

```bash
git add plugins/premium-mobile/references/full.md
git commit -m "feat: write full.md — Expo orchestrator with greenfield + brownfield"
```

---

### Task 14: Write Remaining References and Setup

**Files:**
- Create: `plugins/premium-mobile/references/refactor.md`
- Create: `plugins/premium-mobile/references/research.md`
- Create: `plugins/premium-mobile/setup.sh`
- Create: `plugins/premium-mobile/commands/paywall.md`

- [ ] **Step 1: Write refactor.md**

```markdown
# Expo Refactor

Refactor existing Expo/RN code to premium-stack conventions.

## Detection

Run `references/detection-rules.md`. Focus on ⚠ needs-work areas.

## Architecture -> Zustand

Extract state from components into `lib/stores/`. Use selectors, keep stores focused.

## Design Tokens -> Unistyles

Replace ad-hoc styles with Unistyles `createStyleSheet` + theme tokens. Ensure light/dark mode.

## Components -> Premium Library

Extract repeated patterns into `components/ui/`. Use variant/size props instead of duplicated styles.

## iOS 26 -> @expo/ui

Add `@expo/ui` for native glass effects. Set deployment target to 26.0.

## Verify

```bash
npx expo start --ios
```

Run audit after all refactors.
```

- [ ] **Step 2: Write research.md**

```markdown
# Expo Research

Market research + Apple/Android platform capabilities. Delegates to premium-core.

## Execution

Run `/premium-core research` with app context. This gathers competitor analysis, design patterns, pricing benchmarks. Saves to `.premium/research/`.

For platform-specific capabilities, invoke relevant Axiom agents.
```

- [ ] **Step 3: Write setup.sh**

```bash
#!/bin/bash
set -e

echo "Checking prerequisites for premium-mobile v1 (Expo)..."

command -v node &>/dev/null && echo "Node.js: $(node --version)" || { echo "ERROR: Node.js 20+ required"; exit 1; }
command -v npm &>/dev/null && echo "npm: $(npm --version)" || { echo "ERROR: npm required"; exit 1; }

if command -v expo &>/dev/null; then
    echo "expo: $(expo --version)"
else
    echo "Installing expo-cli..."
    npm install -g expo-cli
fi

if command -v eas &>/dev/null; then
    echo "eas: $(eas --version)"
else
    echo "Installing eas-cli..."
    npm install -g eas-cli
fi

xcodebuild -version &>/dev/null && echo "Xcode: $(xcodebuild -version | head -1)" || echo "WARNING: Xcode not found."

echo ""
echo "premium-mobile v1 setup complete!"
echo ""
echo "Next steps:"
echo "  1. Install community Expo skills:"
echo "     /find-skills expo dev client"
echo "     /find-skills expo module"
echo "     /find-skills expo deployment"
echo "     /find-skills expo ui swiftui"
echo "     /find-skills expo ui jetpack compose"
echo "  2. Configure AWS profile (optional): aws sso login --profile premium-ios"
echo "  3. Start building: /premium-mobile full"
```

- [ ] **Step 4: Write commands/paywall.md**

```markdown
---
description: Set up RevenueCat subscriptions end-to-end for iOS and Android — pricing strategy, product configuration, paywall UI, and App Store / Play Console submission.
---

# Paywall (RevenueCat)

Invoke the **premium-mobile** skill with these arguments: paywall $ARGUMENTS
```

- [ ] **Step 5: Commit**

```bash
git add plugins/premium-mobile/references/refactor.md plugins/premium-mobile/references/research.md plugins/premium-mobile/setup.sh plugins/premium-mobile/commands/paywall.md
git commit -m "feat: write remaining refs, setup.sh, and paywall command"
```

---

### Task 15: Final Validation and Commit

**Files:**
- Verify: all referenced files exist
- Verify: marketplace.json entry correct

- [ ] **Step 1: Validate all reference files exist**

```bash
cd plugins/premium-mobile
for ref in references/expo-strategy.md references/init.md references/configure.md \
  references/create.md references/refactor.md references/audit.md references/full.md \
  references/brownfield-extraction.md references/native-module-authoring.md \
  references/research.md references/paywall-orchestrator.md \
  references/detection-rules.md; do
  [ -f "$ref" ] && echo "✓ $ref" || echo "✗ MISSING: $ref"
done
```

Expected: all ✓

- [ ] **Step 2: Verify plugin.json and marketplace.json**

```bash
grep '"version"' plugins/premium-mobile/.claude-plugin/plugin.json
# Expected: "version": "1.0.0"

cat .claude-plugin/marketplace.json | jq '.plugins[] | select(.name == "premium-mobile")'
# Expected: returns plugin entry
```

- [ ] **Step 3: Final commit**

```bash
git add plugins/premium-mobile/ .claude-plugin/marketplace.json
git commit -m "feat: premium-mobile v1.0.0 — Expo for iOS + Android

Single plugin for both platforms via Expo SDK 54+.
Greenfield: Expo Router, EAS, RevenueCat, Unistyles, Zustand.
Brownfield: audit native -> extract into Expo Modules -> Expo shell -> migrate.
Liquid Glass via @expo/ui swift-ui (iOS), Material 3 via jetpack-compose (Android).
Unistyles for design tokens (near-StyleSheet perf, typed themes).
RevenueCat for cross-platform IAP.

Replaces premium-ios v5 + premium-android v2 Expo editions.
premium-ios v4 and premium-android v1 remain for pure-native users."
```

---

## Phase 2 (Future)

| Task | Reason |
|------|--------|
| Copy `visual-strategies.md` from premium-ios refs | Design direction is platform-agnostic, just needs path update |
| Copy `aws-setup.md` from premium-ios refs | AWS Bedrock + IAM is platform-agnostic |
| Copy `screenshots-capture.md` from premium-ios refs | EAS + fastlane still work |
| Write `expo-ui-patterns.md` | @expo/ui pattern catalog |
| Integration tests | Test full greenfield and brownfield flows |
| Migration guide | Doc for v4 native -> v1 Expo migration |
