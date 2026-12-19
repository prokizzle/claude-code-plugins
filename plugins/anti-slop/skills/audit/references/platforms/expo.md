# Expo and React Native rules

Apply after the general rules. Read the `expo` and `react-native` versions in `package.json` first. If the project uses React Native without Expo, skip the Expo-only items. Any state, styling or navigation library is valid.

Generated `ios/` and `android/` folders are build output if the project creates them with `npx expo prebuild`. Check `.gitignore` and the app config before you report or edit anything in them. For native code written by hand, also load the iOS or Android rules.

## Slop tells

```bash
# Raw colors in components, bypassing the theme
git grep -nE --untracked '(color|Color): *["'\''](#[0-9a-fA-F]{3,8}|rgba?\()' -- '*.tsx' '*.jsx' '*.ts'
# The same card on every surface
git grep -nE --untracked 'borderRadius: *[0-9]+|shadowOpacity|elevation: *[0-9]+' -- '*.tsx' '*.jsx' '*.ts'
# Blur, glass and gradients
git grep -nE --untracked 'BlurView|GlassView|LinearGradient' -- '*.tsx' '*.jsx'
# More than one icon set
git grep -hoE --untracked '(Ionicons|MaterialIcons|MaterialCommunityIcons|FontAwesome[0-9]*|Feather|AntDesign|Entypo)' -- '*.tsx' '*.jsx' | sort | uniq -c
# Hard-coded interface text
git grep -nE --untracked '<Text[^>]*>[A-Za-z]' -- '*.tsx' '*.jsx'
```

- Every block is a `View` with the same radius and shadow. Group with spacing first.
- Metric tiles in a `numColumns` list in an app whose subject is not metrics.
- A title, subtitle and image at the top of lists, details and settings.
- Settings as a gallery of cards.
- One design forced on both platforms: iOS back behavior on Android, or Material controls on iOS.
- Confetti, particles or haptics on ordinary taps.
- Each screen with its own copy of the same button, colors and spacing.
- `any` or `as any` on navigation parameters and API responses.

## Modernization

```bash
# Removed or deprecated modules
git grep -nE --untracked 'expo-av|from ["'\'']expo-permissions|from ["'\'']expo-app-loading' -- '*.tsx' '*.ts' '*.jsx' '*.js' '*package.json'
# SafeAreaView: the one from react-native is deprecated
git grep -nE --untracked 'SafeAreaView' -- '*.tsx' '*.jsx'
# Size read once, and wrong after a rotation or resize
git grep -nE --untracked 'Dimensions\.get\(' -- '*.tsx' '*.ts' '*.jsx' '*.js'
# JavaScript-driven animation
git grep -nE --untracked 'useNativeDriver: *false|LayoutAnimation' -- '*.tsx' '*.ts' '*.jsx' '*.js'
```

- `expo-av` is replaced by `expo-audio` and `expo-video`, and recent SDKs no longer include it.
- `SafeAreaView` from `react-native` is deprecated from React Native 0.81. Use `react-native-safe-area-context`.
- `useWindowDimensions` follows rotation, split screen and foldables. `Dimensions.get` at module level does not.
- Run `npx expo-doctor` and `npx expo install --check` for dependency versions that do not fit the SDK. Do not upgrade the SDK as part of a cleanup; report it as a decision.

## Quality checks

```bash
# Anything with this prefix is readable in the shipped app
git grep -nE --untracked 'EXPO_PUBLIC_[A-Z_]*(SECRET|PRIVATE|PASSWORD|SERVICE)' -- .
# Tokens in unencrypted storage
git grep -nEi --untracked 'AsyncStorage\.setItem\(.*(token|password|secret|session)' -- '*.tsx' '*.ts' '*.jsx' '*.js'
# Long lists without virtualization
git grep -nE --untracked -A4 '<ScrollView' -- '*.tsx' '*.jsx'
# Pressable elements: check each for a label, a role and a pressed state
git grep -nE --untracked '<(Pressable|TouchableOpacity|TouchableWithoutFeedback)' -- '*.tsx' '*.jsx'
# Errors discarded
git grep -nE --untracked 'catch *(\([^)]*\))? *\{ *\}|\.catch\(\(\) *=> *(\{ *\}|null|undefined)\)' -- '*.tsx' '*.ts' '*.jsx' '*.js'
# Logging left in app code
git grep -nE --untracked 'console\.(log|debug)' -- '*.tsx' '*.ts' '*.jsx' '*.js'
```

- **Secrets:** a value in an `EXPO_PUBLIC_` variable, in the app config or in JavaScript ships to every user. Moving a secret from code to `EXPO_PUBLIC_` does not protect it. Keep it on a server.
- **Storage:** tokens go in `expo-secure-store` or the platform equivalent.
- **Accessibility:** icon-only controls have an `accessibilityLabel` and `accessibilityRole`; targets are at least 44 pt on iOS and 48 dp on Android, with `hitSlop` if the visual is smaller; text scales with the system setting; animation respects reduced motion.
- **States:** each control shows pressed and disabled states. Each screen handles loading, empty, error and offline.
- **Lists:** long or unbounded data uses `FlatList`, `SectionList` or another virtualized list, with stable keys.
- **Effects:** no `useEffect` that only copies props to state. Subscriptions and timers are cleaned up, and late responses do not overwrite newer ones.
- **Links and notifications:** they open the right screen from a cold start as well as from the background. Treat link parameters as untrusted input.
- **Layout:** check both platforms, a small phone, a tablet if it is supported, the open keyboard, and Android edge to edge.
- **Dark mode:** check the status bar, the splash screen and the background seen during navigation.
- **Platform differences:** repeated `Platform.OS` checks in one component suggest separate `.ios.tsx` and `.android.tsx` files.
- **Images:** they have set dimensions and are not decoded at many times their displayed size.

## Usually not a finding

- `@expo/vector-icons`, if the app uses one set consistently.
- `TouchableOpacity`. It is not deprecated.
- Public keys meant for clients in `EXPO_PUBLIC_` variables, such as a publishable payments key.
- Inline styles for a value computed at run time.
