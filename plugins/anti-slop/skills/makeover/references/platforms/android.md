# Android rules

Apply after the general rules. Read `minSdk`, `targetSdk`, the Kotlin version and the Compose version first; they decide which items apply. Views, Compose, and any architecture or injection library are all valid: judge whether the project is consistent with itself.

A match is a candidate, not a finding: read the code before you report it.

## Slop tells

```bash
# Project-template theme colors that nobody changed
git grep -nE --untracked 'Purple(40|80)|PurpleGrey|Pink(40|80)|6650a4|6750A4' -- '*.kt' '*.xml'
# Raw colors in composables, bypassing the theme
git grep -nE --untracked 'Color\(0x|Color\.(Blue|Red|Green|Magenta|Gray)' -- '*.kt'
# The same shape and elevation everywhere
git grep -nE --untracked 'RoundedCornerShape\([0-9]+\.dp\)|[eE]levation *= *[0-9]+\.dp' -- '*.kt'
# Cards: check whether settings rows and list items are all wrapped in one
git grep -nE --untracked '(Elevated|Outlined)?Card\(' -- '*.kt'
# Glow, shimmer, confetti and gradients
git grep -nEi --untracked 'shimmer|confetti|Brush\.(linear|horizontal|vertical|radial)Gradient' -- '*.kt'
# Hard-coded interface text
git grep -nE --untracked 'Text\((text *= *)?"' -- '*.kt'
```

- Metric tiles in a `LazyVerticalGrid` in an app whose subject is not metrics.
- iOS habits: frosted bars, chevrons on every row, a back label, bottom sheets styled as iOS alerts.
- More than five destinations in the bottom bar.
- A custom top bar, switch or dialog that loses the behavior of the Material one.
- A use case, repository and data source for each call, where each layer only forwards to the next.
- An interface with one `Impl` class and no test double.
- Business logic or network calls in a composable.

## Modernization

```bash
# Flow collection that ignores the lifecycle
git grep -nE --untracked 'collectAsState\(' -- '*.kt'
# Deprecated encrypted storage
git grep -nE --untracked 'EncryptedSharedPreferences|EncryptedFile|security-crypto' -- '*.kt' '*.java' '*.kts' '*.gradle' '*.toml'
# Back handling that stops working with target SDK 36
git grep -nE --untracked 'onBackPressed\(|KEYCODE_BACK|enableOnBackInvokedCallback' -- '*.kt' '*.java' '*.xml'
# Edge-to-edge opt-out, fixed orientation and fixed size
git grep -nE --untracked 'windowOptOutEdgeToEdgeEnforcement|screenOrientation|resizeableActivity|AspectRatio=' -- '*.xml'
# Material 2 components. A finding only if the app also imports material3. Icons and ripple serve both
git grep -nE --untracked 'import androidx\.compose\.material\.' -- '*.kt' | grep -vE 'compose\.material\.(icons|ripple)'
```

- **Target SDK 35:** the app draws edge to edge on Android 15. Check that nothing sits under the system bars or the keyboard.
- **Target SDK 36:** the edge-to-edge opt-out is ignored, predictive back is on by default, `onBackPressed` is not called, and orientation and resize limits are ignored on displays at least 600 dp wide. Use `BackHandler` or `OnBackPressedDispatcher`, and make layouts adapt.
- `androidx.security:security-crypto` is deprecated. For existing data, plan a migration that keeps users signed in. Do not add it to new code; use a key from the Android Keystore, and exclude the file from backup.
- Use `collectAsStateWithLifecycle` when the project already has the lifecycle Compose library.
- From Kotlin 2.0.20, strong skipping is on by default and lambdas in composables are remembered. Do not report unremembered lambdas, or add `@Stable` and `@Immutable`, without a measurement.
- `LiveData` and Views still work. Note them as options, not defects.

## Quality checks

```bash
# Errors discarded, and assertions that crash
git grep -nE --untracked 'catch *\([^)]*\) *\{ *\}|!!|runCatching' -- '*.kt'
# Catch-all in coroutines: it can also catch cancellation
git grep -nE --untracked 'catch *\( *[A-Za-z_][A-Za-z0-9_]* *: *(Exception|Throwable) *\)' -- '*.kt'
# Work without an owner, or blocking the thread
git grep -nE --untracked 'GlobalScope|runBlocking|Thread\.sleep' -- '*.kt'
# Work started from composition
git grep -nE --untracked 'LaunchedEffect\((Unit|true)\)' -- '*.kt'
# Images and icons without a description (null is right for decoration)
git grep -nE --untracked 'contentDescription *= *(null|"")' -- '*.kt'
# Manifest and network safety
git grep -nE --untracked 'usesCleartextTraffic="true"|debuggable="true"|exported="true"|allowBackup="true"' -- '*.xml'
```

- **Accessibility:** touch targets are at least 48x48 dp; custom `clickable` elements have a role and a label; grouped content is read as one item; text uses `sp` and survives the largest font size; contrast is at least 4.5:1 for text.
- **State:** input and scroll position survive rotation and process death (`rememberSaveable` or `SavedStateHandle`). `remember` alone does not.
- **Side effects:** no network, database or navigation call directly in composition. A one-time load in `LaunchedEffect(Unit)` runs again when the screen returns; check that this is intended.
- **Coroutines:** a broad `catch` rethrows `CancellationException`. Scopes end with their owner.
- **Lists:** lazy lists have stable keys. No sorting or filtering on each recomposition without `remember`.
- **Performance:** judge it on a release build. Debug Compose builds are slow.
- **Security:** exported components check their callers and input; no secrets in resources, `BuildConfig` or Gradle files, because all of them can be read from the APK.
- **Permissions:** each one is requested when it is needed, and the app still works if it is refused, including notifications on Android 13 and later.
- **Adaptive layout:** check a phone, a foldable or tablet width, split screen and landscape.
- **Theme:** light, dark and dynamic color (if it is enabled) all keep readable contrast.
- **Lint:** run the project's own lint task and read the results. Check that a lint baseline does not hide new problems.

## Usually not a finding

- Material components and Material icons used consistently with the project's own theme.
- `contentDescription = null` on decoration, or beside text that says the same thing.
- `exported="true"` on the launcher activity.
- `!!` in tests.
