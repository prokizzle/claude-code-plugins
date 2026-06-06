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
npx expo install zustand react-native-unistyles react-native-purchases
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
  colors: {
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
import Purchases, { LOG_LEVEL } from 'react-native-purchases';

const API_KEYS = {
  ios: process.env.EXPO_PUBLIC_RC_IOS_API_KEY ?? '',
  android: process.env.EXPO_PUBLIC_RC_ANDROID_API_KEY ?? '',
};

export function configureRevenueCat() {
  const apiKey = Platform.select(API_KEYS);
  if (!apiKey) {
    const msg = 'RevenueCat API key not configured. Set EXPO_PUBLIC_RC_IOS_API_KEY and EXPO_PUBLIC_RC_ANDROID_API_KEY in .env.local';
    console.error(msg);
    return;
  }
  Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  Purchases.configure({ apiKey, entitlementVerificationMode: 'INFORMATIONAL' });
}

export async function getOfferings() {
  try {
    return await Purchases.getOfferings();
  } catch (e: unknown) {
    console.error('[RevenueCat] Failed to get offerings:', e);
    throw e;
  }
}
export async function getCustomerInfo() {
  try {
    return await Purchases.getCustomerInfo();
  } catch (e: unknown) {
    console.error('[RevenueCat] Failed to get customer info:', e);
    throw e;
  }
}
export async function purchasePackage(pkg: PurchasesPackage) {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return customerInfo;
  } catch (e: unknown) {
    console.error('[RevenueCat] Purchase failed for package:', pkg.identifier, e);
    throw e;
  }
}
export async function restorePurchases() {
  try {
    return await Purchases.restorePurchases();
  } catch (e: unknown) {
    console.error('[RevenueCat] Restore failed:', e);
    throw e;
  }
}
```

**lib/stores/useRevenueCatStore.ts:**

```ts
import { create } from 'zustand';
import Purchases, { type CustomerInfo, type PurchasesOfferings } from 'react-native-purchases';

interface RevenueCatState {
  customerInfo: CustomerInfo | null;
  offerings: PurchasesOfferings | null;
  isReady: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export const useRevenueCatStore = create<RevenueCatState>((set) => ({
  customerInfo: null,
  offerings: null,
  isReady: false,
  error: null,
  refresh: async () => {
    try {
      const [customerInfo, offerings] = await Promise.all([
        Purchases.getCustomerInfo(),
        Purchases.getOfferings(),
      ]);
      set({ customerInfo, offerings, isReady: true, error: null });
    } catch (e: unknown) {
      const message = (e as { message?: string })?.message ?? String(e ?? 'Unknown error');
      console.error('[RevenueCatStore] Failed to refresh:', e);
      set({ isReady: true, error: message });
    }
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
        "appleId": "user@example.com",
        "ascAppId": "1234567890",
        "appleTeamId": "ABCDEF1234"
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
- IAP: RevenueCat via `react-native-purchases`
- Native: Expo Modules API for platform features
```

## Step 10: Verify

```bash
npx expo start --ios
```

Must launch in simulator without errors.
