# Paywall & Subscription Orchestrator (RevenueCat)

End-to-end: pricing strategy -> RevenueCat setup -> paywall UI -> screenshots -> submit.

## Prerequisites

- RevenueCat account with Apple/Google API keys
- EXPO_PUBLIC_RC_IOS_API_KEY and EXPO_PUBLIC_RC_ANDROID_API_KEY in .env.local
- EAS configured
- marketing-skills plugin enabled

## Phase 1: Pricing Strategy

Delegate to `npx skills use coreyhaines31/marketingskills@pricing-strategy` and `npx skills use coreyhaines31/marketingskills@paywall-upgrade-cro` from marketing-skills.
Record to .premium/monetization/pricing.md.

## Phase 2: RevenueCat Setup

1. https://app.revenuecat.com -> create entitlements (e.g., premium)
2. Create products matching App Store Connect / Play Console products
3. Create offerings (e.g., default with monthly/annual packages)
4. RevenueCat auto-syncs products from ASC/Play Console

## Phase 3: Paywall Store

lib/stores/usePaywallStore.ts:

import { create } from 'zustand';
import Purchases, { type PurchasesPackage, type PurchasesOfferings, type CustomerInfo } from 'react-native-purchases';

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
    } catch (e: unknown) {
      const message = (e as { message?: string })?.message ?? String(e ?? 'Failed to load offerings');
      console.error('[PaywallStore] Failed to load offerings:', e);
      set({ error: message });
    }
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
    } catch (e: unknown) {
      const message = (e as { message?: string })?.message ?? String(e ?? 'Purchase failed');
      console.error('[PaywallStore] Purchase failed:', e);
      const userCancelled = (e as { userCancelled?: boolean })?.userCancelled ?? false;
      if (!userCancelled) set({ error: message });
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
    } catch (e: unknown) {
      const message = (e as { message?: string })?.message ?? String(e ?? 'Restore failed');
      console.error('[PaywallStore] Restore failed:', e);
      set({ error: message, isPurchasing: false });
      return null;
    }
  },
}));

## Phase 4: Paywall Screen

app/paywall.tsx uses usePaywallStore, iterates over offerings.current.availablePackages, renders SurfaceCard for each package, Button for purchase/restore, error display. See references/create.md for component API.

## Phase 5: Entitlement Guard

components/EntitlementGuard.tsx:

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

## Phase 6: Screenshots & Submit

Screenshots: `premium-core/references/screenshots.md` (capture, compose, quality-check, metadata, upload).
eas submit --platform ios --profile production
