# Expo Create

Visual strategy, Unistyles design system, Expo Router screens, components, paywall UI.

## Step 1: Visual Strategy

Read `references/visual-strategies.md`. Present 3-4 style directions. Record choice to `.premium/design/visual-strategy.md`.

## Step 2: Design System (Unistyles)

Update `lib/theme/tokens.ts` with chosen palette:

// lib/theme/tokens.ts -- replace starter tokens with branded palette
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

## Step 3: Premium Components

**components/ui/Button.tsx:**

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
  base: { borderRadius: theme.radii.md, alignItems: 'center', justifyContent: 'center' },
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
  textWhite: { color: '#ffffff' },
  textDefault: { color: theme.colors.foreground },
}));

export function Button({ variant = 'primary', size = 'md', label, disabled, onPress }: ButtonProps) {
  const { styles } = useStyles(buttonStyles);
  const isWhiteText = variant === 'primary' || variant === 'secondary';
  return (
    <Pressable
      style={[styles.base, styles[size], styles[variant], disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.text, styles[`text${size === 'sm' ? 'Sm' : size === 'md' ? 'Md' : 'Lg'}`], isWhiteText ? styles.textWhite : styles.textDefault]}>
        {label}
      </Text>
    </Pressable>
  );
}

**components/ui/SurfaceCard.tsx:**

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
  glass: { backgroundColor: theme.colors.surface + 'CC' },
}));

export function SurfaceCard({ variant = 'elevated', style, children }: SurfaceCardProps) {
  const { styles } = useStyles(cardStyles);
  return <View style={[styles.base, styles[variant], style]}>{children}</View>;
}

**components/ui/GlassView.tsx:**

import { Platform } from 'react-native';
import { SwiftUIView } from '@expo/ui/swift-ui';
import { View } from 'react-native';
import { useStyles, createStyleSheet } from 'react-native-unistyles';

interface GlassViewProps {
  intensity?: number;
  children: React.ReactNode;
}

const glassStyles = createStyleSheet((theme) => ({
  fallback: { backgroundColor: theme.colors.surface + 'B3', borderRadius: theme.radii.lg },
}));

export function GlassView({ intensity = 0.8, children }: GlassViewProps) {
  const { styles } = useStyles(glassStyles);
  if (Platform.OS !== 'ios') {
    return <View style={styles.fallback}>{children}</View>;
  }
  return (
    <SwiftUIView swiftUI={`ZStack { GlassEffectView(intensity: ${intensity}) ContentView() }`}>
      {children}
    </SwiftUIView>
  );
}

## Step 4: Tab Bar Icons

Use `@expo/vector-icons` (bundled):

import { Ionicons } from '@expo/vector-icons';

// In app/(tabs)/_layout.tsx:
<Tabs.Screen
  name="index"
  options={{
    title: 'Home',
    tabBarIcon: ({ color, size }) => <Ionicons name="home" size={size} color={color} />,
  }}
/>

## Step 5: Liquid Glass Chrome on iOS 26

In `app/(tabs)/_layout.tsx`:

<Tabs
  screenOptions={{
    tabBarStyle: Platform.OS === 'ios' && parseInt(Platform.Version as string, 10) >= 26
      ? { position: 'absolute', bottom: 20, left: 20, right: 20, borderRadius: 20, backgroundColor: 'transparent' }
      : undefined,
  }}
>

## Step 6: Verify

`npx expo start --ios`

Confirm: design tokens render, components handle light/dark, glass effects appear on iOS 26 sim.
