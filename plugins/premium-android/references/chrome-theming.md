# Material 3 Chrome Theming

Applies your design system tokens to all Material 3 chrome — TopAppBar, BottomNavigationBar, NavigationRail, system bars, and Scaffold — **without replacing native controls**. This preserves adaptive behavior, accessibility, and edge-to-edge rendering.

## Core Principle

Material 3 composables receive color/typography tokens via `MaterialTheme`. Never hardcode colors in chrome composables — always pull from `MaterialTheme.colorScheme` or your token layer so light/dark and Dynamic Color work automatically.

---

## 1. TopAppBar

Three variants share the same API; pick by content density:

```kotlin
// Small — single-line, stays fixed
TopAppBar(
    title = { Text("Title", style = MaterialTheme.typography.titleLarge) },
    navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null) } },
    actions = { IconButton(onClick = onSearch) { Icon(Icons.Default.Search, null) } },
    scrollBehavior = scrollBehavior,             // pin or exit-until-collapsed
    colors = TopAppBarDefaults.topAppBarColors(
        containerColor = MaterialTheme.colorScheme.surface,
        titleContentColor = MaterialTheme.colorScheme.onSurface,
        actionIconContentColor = MaterialTheme.colorScheme.onSurfaceVariant,
    ),
)

// Medium / Large — collapses on scroll
MediumTopAppBar(title = { Text("Section") }, scrollBehavior = scrollBehavior)
LargeTopAppBar(title = { Text("Page") }, scrollBehavior = scrollBehavior)
```

**scrollBehavior** wires the bar to a `LazyColumn` / `Column` scroll state:

```kotlin
val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
val scrollBehavior = TopAppBarDefaults.pinnedScrollBehavior()   // always visible

Scaffold(
    topBar = { LargeTopAppBar(scrollBehavior = scrollBehavior, ...) },
    modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
) { ... }
```

---

## 2. BottomNavigationBar

Use `NavigationBar` + `NavigationBarItem`. Selected item drives tonal highlight automatically.

```kotlin
NavigationBar(
    containerColor = MaterialTheme.colorScheme.surfaceContainer,
    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
) {
    items.forEachIndexed { index, item ->
        NavigationBarItem(
            selected = selectedIndex == index,
            onClick = { onTabSelected(index) },
            icon = {
                BadgedBox(badge = {
                    if (item.badgeCount > 0) Badge { Text("${item.badgeCount}") }
                }) {
                    Icon(
                        imageVector = if (selectedIndex == index) item.selectedIcon else item.unselectedIcon,
                        contentDescription = item.label,
                    )
                }
            },
            label = { Text(item.label) },
            colors = NavigationBarItemDefaults.colors(
                selectedIconColor = MaterialTheme.colorScheme.onSecondaryContainer,
                selectedTextColor = MaterialTheme.colorScheme.onSurface,
                indicatorColor = MaterialTheme.colorScheme.secondaryContainer,
                unselectedIconColor = MaterialTheme.colorScheme.onSurfaceVariant,
            ),
        )
    }
}
```

---

## 3. NavigationRail (Tablet / Foldable)

Show `NavigationRail` instead of `NavigationBar` when `windowSizeClass.widthSizeClass >= WindowWidthSizeClass.Medium`.

```kotlin
NavigationRail(
    header = {
        FloatingActionButton(onClick = onCompose) { Icon(Icons.Default.Edit, null) }
    },
    containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
) {
    Spacer(Modifier.weight(1f))          // center items vertically
    items.forEachIndexed { index, item ->
        NavigationRailItem(
            selected = selectedIndex == index,
            onClick = { onTabSelected(index) },
            icon = { Icon(item.icon, item.label) },
            label = { Text(item.label) },
            alwaysShowLabel = false,     // show label only when selected
        )
    }
    Spacer(Modifier.weight(1f))
}
```

Embed rail + content in a `Row` inside your root `Scaffold`:

```kotlin
Row(Modifier.fillMaxSize()) {
    NavigationRail { ... }
    Scaffold(topBar = { ... }) { content() }
}
```

---

## 4. System Bars (Edge-to-Edge)

Call once in `Activity.onCreate` — before `setContent`:

```kotlin
enableEdgeToEdge(
    statusBarStyle = SystemBarStyle.auto(
        lightScrim = android.graphics.Color.TRANSPARENT,
        darkScrim  = android.graphics.Color.TRANSPARENT,
    ),
    navigationBarStyle = SystemBarStyle.auto(
        lightScrim = android.graphics.Color.TRANSPARENT,
        darkScrim  = android.graphics.Color.TRANSPARENT,
    ),
)
```

In Compose, handle insets so content isn't obscured:

```kotlin
Scaffold(
    modifier = Modifier.fillMaxSize(),
) { innerPadding ->
    // innerPadding already includes status + nav bar insets from Scaffold
    ContentScreen(modifier = Modifier.padding(innerPadding))
}
```

For custom inset handling outside `Scaffold`:

```kotlin
Box(Modifier.windowInsetsPadding(WindowInsets.systemBars)) { ... }
// or per-side:
Box(Modifier.statusBarsPadding().navigationBarsPadding()) { ... }
```

---

## 5. Dynamic Color (Material You)

Prefer Dynamic Color on Android 12+ with a static fallback:

```kotlin
@Composable
fun AppTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    val dynamicColorSupported = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
    val colorScheme = when {
        dynamicColorSupported && darkTheme  -> dynamicDarkColorScheme(LocalContext.current)
        dynamicColorSupported && !darkTheme -> dynamicLightColorScheme(LocalContext.current)
        darkTheme  -> darkColorScheme(primary = BrandPurple, secondary = BrandTeal)
        else       -> lightColorScheme(primary = BrandPurple, secondary = BrandTeal)
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        content = content,
    )
}
```

Dynamic schemes extract a full 30-role tonal palette from the user's wallpaper. Never override individual `colorScheme` slots with hardcoded values — doing so breaks Dynamic Color coherence.

---

## 6. Scaffold Integration

Compose all chrome in a single `Scaffold` at your nav host root:

```kotlin
val scrollBehavior = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
val drawerState = rememberDrawerState(DrawerValue.Closed)

ModalNavigationDrawer(
    drawerState = drawerState,
    drawerContent = { ModalDrawerSheet { DrawerContent() } },
) {
    Scaffold(
        modifier = Modifier.nestedScroll(scrollBehavior.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = { Text(currentTitle) },
                navigationIcon = {
                    IconButton(onClick = { scope.launch { drawerState.open() } }) {
                        Icon(Icons.Default.Menu, "Open menu")
                    }
                },
                scrollBehavior = scrollBehavior,
            )
        },
        bottomBar = { if (!isTablet) BottomNavBar(selectedIndex, onTabSelected) },
        floatingActionButton = { ExtendedFloatingActionButton(onClick = onFab) { ... } },
        floatingActionButtonPosition = FabPosition.End,
    ) { innerPadding ->
        NavHost(navController, startDestination, Modifier.padding(innerPadding)) { ... }
    }
}
```

---

## Anti-Patterns

- Hardcoding `Color(0xFF...)` in `containerColor` — breaks Dynamic Color and dark mode
- Calling `enableEdgeToEdge()` after `setContent` — system bar colors won't apply
- Applying both `NavigationBar` and `NavigationRail` unconditionally — check window size class
- Using `Modifier.padding(top = 24.dp)` to fake status bar insets — use `WindowInsets` APIs
- Passing `scrollBehavior` to a `TopAppBar` without the matching `nestedScroll` modifier on `Scaffold` — bar won't collapse
