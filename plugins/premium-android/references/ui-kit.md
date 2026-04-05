# Compose UI Kit — Material 3

Production-ready, theme-aware Jetpack Compose components using **Material 3** throughout. All components read from `MaterialTheme` tokens for colors, typography, and shapes — no hardcoded values.

## Prerequisites

Ensure the M3 theme foundation exists before scaffolding:
1. **MaterialTheme** configured with custom `ColorScheme`, `Typography`, `Shapes`
2. **Design tokens** — color roles (`primary`, `surface`, `error`), spacing constants, corner radii
3. **Hilt DI** wired for any ViewModels used in screens

---

## 1. Component Library Setup

**Package structure** — organize by feature, not by type:
```
ui/
├── theme/
│   ├── AppTheme.kt          # MaterialTheme wrapper
│   ├── Color.kt             # ColorScheme light + dark
│   ├── Type.kt              # Typography scale
│   └── Shape.kt             # ShapeKeyTokens overrides
├── components/              # Shared reusable composables
│   ├── buttons/
│   ├── cards/
│   ├── inputs/
│   └── states/
└── screens/                 # Feature screens
```

**Theme integration:**
```kotlin
@Composable
fun AppTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) darkColorScheme(
        primary = Purple80,
        secondary = PurpleGrey80,
    ) else lightColorScheme(
        primary = Purple40,
        secondary = PurpleGrey40,
    )
    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        shapes = AppShapes,
        content = content
    )
}
```

**Rule:** All composables read colors via `MaterialTheme.colorScheme.*`, typography via `MaterialTheme.typography.*`, shapes via `MaterialTheme.shapes.*`. Never use raw `Color(0xFF...)` in UI code.

---

## 2. Buttons

**When to use:**
- `FilledButton` — primary action, one per screen
- `OutlinedButton` — secondary action alongside a filled button
- `TextButton` — low-emphasis actions (cancel, skip)
- `IconButton` — toolbar/icon-only actions (24dp tap target minimum: 48dp)
- `FloatingActionButton` — primary screen action in a fixed position
- `ExtendedFAB` — FAB with label when the action needs reinforcement

```kotlin
// Filled — M3 tokens: containerColor = primary, contentColor = onPrimary
Button(
    onClick = onConfirm,
    modifier = Modifier.fillMaxWidth(),
    colors = ButtonDefaults.buttonColors(
        containerColor = MaterialTheme.colorScheme.primary,
        contentColor = MaterialTheme.colorScheme.onPrimary,
    ),
    shape = MaterialTheme.shapes.medium,
) {
    Text("Confirm", style = MaterialTheme.typography.labelLarge)
}

// Outlined — tokens: border = primary, contentColor = primary
OutlinedButton(onClick = onCancel, modifier = Modifier.fillMaxWidth()) {
    Text("Cancel")
}

// Text button — low emphasis
TextButton(onClick = onSkip) { Text("Skip for now") }

// Icon button — toolbar or list row action
IconButton(onClick = onEdit) {
    Icon(Icons.Default.Edit, contentDescription = "Edit")
}

// FAB
FloatingActionButton(
    onClick = onCreate,
    containerColor = MaterialTheme.colorScheme.primaryContainer,
) {
    Icon(Icons.Default.Add, contentDescription = "Create")
}

// Extended FAB — collapses on scroll if needed
ExtendedFloatingActionButton(
    onClick = onCreate,
    expanded = listState.isScrollingUp(),
    icon = { Icon(Icons.Default.Add, contentDescription = null) },
    text = { Text("New entry") },
)

@Preview(showBackground = true)
@Composable
private fun ButtonsPreview() {
    AppTheme {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(16.dp)) {
            Button(onClick = {}) { Text("Filled") }
            OutlinedButton(onClick = {}) { Text("Outlined") }
            TextButton(onClick = {}) { Text("Text") }
        }
    }
}
```

---

## 3. Cards

**When to use:**
- `ElevatedCard` — content that needs visual separation on flat backgrounds
- `FilledCard` — subtle grouping on colored/image backgrounds; default M3 card
- `OutlinedCard` — bordered container; use when elevation is inappropriate (e.g., list of items)

```kotlin
// Elevated — tokens: containerColor = surfaceContainerLow, elevation = CardDefaults.elevatedCardElevation
ElevatedCard(
    modifier = Modifier.fillMaxWidth(),
    shape = MaterialTheme.shapes.medium,
    colors = CardDefaults.elevatedCardColors(
        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
    ),
) {
    Column(modifier = Modifier.padding(16.dp)) {
        Text("Title", style = MaterialTheme.typography.titleMedium)
        Spacer(modifier = Modifier.height(4.dp))
        Text("Supporting text", style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

// Filled — tokens: containerColor = surfaceContainerHighest
FilledCard(modifier = Modifier.fillMaxWidth()) {
    // content
}

// Outlined — tokens: border = outline
OutlinedCard(modifier = Modifier.fillMaxWidth()) {
    // content
}

@Preview
@Composable
private fun CardPreview() {
    AppTheme {
        ElevatedCard(modifier = Modifier.padding(16.dp)) {
            Text("Card content", modifier = Modifier.padding(16.dp))
        }
    }
}
```

---

## 4. Inputs

**When to use:**
- `TextField` (filled) — default; visually distinct; use in forms with a colored background
- `OutlinedTextField` — bordered; use on white/surface backgrounds
- `SearchBar` / `DockedSearchBar` — search UX with suggestions; replaces custom search rows
- `ExposedDropdownMenuBox` — select from a fixed list of options

```kotlin
// Filled text field
var text by remember { mutableStateOf("") }
TextField(
    value = text,
    onValueChange = { text = it },
    label = { Text("Email") },
    leadingIcon = { Icon(Icons.Default.Email, contentDescription = null) },
    isError = text.isNotEmpty() && !text.contains("@"),
    supportingText = {
        if (text.isNotEmpty() && !text.contains("@")) Text("Invalid email")
    },
    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
    modifier = Modifier.fillMaxWidth(),
)

// Outlined text field
OutlinedTextField(
    value = text,
    onValueChange = { text = it },
    label = { Text("Password") },
    visualTransformation = PasswordVisualTransformation(),
    modifier = Modifier.fillMaxWidth(),
)

// Search bar (M3 — replaces custom search rows)
var query by remember { mutableStateOf("") }
var active by remember { mutableStateOf(false) }
SearchBar(
    query = query,
    onQueryChange = { query = it },
    onSearch = { active = false },
    active = active,
    onActiveChange = { active = it },
    placeholder = { Text("Search entries") },
    leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
) {
    // Suggestions list here
}

// Exposed dropdown menu
var expanded by remember { mutableStateOf(false) }
var selectedOption by remember { mutableStateOf(options.first()) }
ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = it }) {
    OutlinedTextField(
        value = selectedOption,
        onValueChange = {},
        readOnly = true,
        label = { Text("Category") },
        trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded) },
        modifier = Modifier.menuAnchor().fillMaxWidth(),
    )
    ExposedDropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
        options.forEach { option ->
            DropdownMenuItem(text = { Text(option) }, onClick = {
                selectedOption = option
                expanded = false
            })
        }
    }
}
```

---

## 5. Lists

**When to use:**
- `LazyColumn` — any scrollable list of items
- `ListItem` — standard M3 row layout (leading/trailing slots, headline, supporting text)
- `SwipeToDismissBox` — swipe-to-delete or swipe-to-archive row actions

```kotlin
// LazyColumn with ListItem
LazyColumn(contentPadding = PaddingValues(vertical = 8.dp)) {
    items(entries, key = { it.id }) { entry ->
        ListItem(
            headlineContent = { Text(entry.title) },
            supportingContent = { Text(entry.subtitle, style = MaterialTheme.typography.bodySmall) },
            leadingContent = {
                Icon(Icons.Default.Favorite, contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary)
            },
            trailingContent = {
                IconButton(onClick = { onDelete(entry) }) {
                    Icon(Icons.Default.Delete, contentDescription = "Delete")
                }
            },
            modifier = Modifier.clickable { onSelect(entry) },
        )
        HorizontalDivider()
    }
}

// Swipe to dismiss
val dismissState = rememberSwipeToDismissBoxState(
    confirmValueChange = { value ->
        if (value == SwipeToDismissBoxValue.EndToStart) { onDelete(entry); true } else false
    }
)
SwipeToDismissBox(
    state = dismissState,
    backgroundContent = {
        Box(
            modifier = Modifier.fillMaxSize().background(MaterialTheme.colorScheme.errorContainer),
            contentAlignment = Alignment.CenterEnd,
        ) {
            Icon(Icons.Default.Delete, contentDescription = "Delete",
                tint = MaterialTheme.colorScheme.onErrorContainer,
                modifier = Modifier.padding(end = 16.dp))
        }
    },
) {
    ListItem(headlineContent = { Text(entry.title) })
}
```

---

## 6. Dialogs

**When to use:**
- `AlertDialog` — confirmations, destructive actions, brief information
- `DatePickerDialog` — date selection; wraps M3 `DatePicker`
- `TimePickerDialog` — time selection; wraps M3 `TimePicker` (no built-in wrapper — compose manually)

```kotlin
// Alert dialog
if (showDeleteConfirm) {
    AlertDialog(
        onDismissRequest = { showDeleteConfirm = false },
        title = { Text("Delete entry?") },
        text = { Text("This action cannot be undone.") },
        confirmButton = {
            TextButton(onClick = { onDelete(); showDeleteConfirm = false }) {
                Text("Delete", color = MaterialTheme.colorScheme.error)
            }
        },
        dismissButton = {
            TextButton(onClick = { showDeleteConfirm = false }) { Text("Cancel") }
        },
    )
}

// Date picker dialog
val datePickerState = rememberDatePickerState()
if (showDatePicker) {
    DatePickerDialog(
        onDismissRequest = { showDatePicker = false },
        confirmButton = {
            TextButton(onClick = {
                selectedDate = datePickerState.selectedDateMillis
                showDatePicker = false
            }) { Text("OK") }
        },
        dismissButton = {
            TextButton(onClick = { showDatePicker = false }) { Text("Cancel") }
        },
    ) {
        DatePicker(state = datePickerState)
    }
}

// Time picker (manual wrapper — no DatePickerDialog equivalent)
if (showTimePicker) {
    val timePickerState = rememberTimePickerState()
    AlertDialog(
        onDismissRequest = { showTimePicker = false },
        title = { Text("Select time") },
        text = { TimePicker(state = timePickerState) },
        confirmButton = {
            TextButton(onClick = {
                selectedHour = timePickerState.hour
                selectedMinute = timePickerState.minute
                showTimePicker = false
            }) { Text("OK") }
        },
        dismissButton = { TextButton(onClick = { showTimePicker = false }) { Text("Cancel") } },
    )
}
```

---

## 7. Bottom Sheets

**When to use:**
- `ModalBottomSheet` — overlays content; dismiss by swiping or tapping scrim; use for contextual actions
- Standard (persistent) bottom sheet — always visible, partial or full; use `BottomSheetScaffold`

```kotlin
// Modal bottom sheet
val sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true)
if (showSheet) {
    ModalBottomSheet(
        onDismissRequest = { showSheet = false },
        sheetState = sheetState,
        containerColor = MaterialTheme.colorScheme.surfaceContainerLow,
    ) {
        Column(modifier = Modifier.padding(horizontal = 16.dp).navigationBarsPadding()) {
            Text("Options", style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.padding(bottom = 16.dp))
            // Sheet content
        }
    }
}

// Persistent bottom sheet via BottomSheetScaffold
val scaffoldState = rememberBottomSheetScaffoldState()
BottomSheetScaffold(
    scaffoldState = scaffoldState,
    sheetContent = {
        Column(modifier = Modifier.padding(16.dp)) {
            Text("Details", style = MaterialTheme.typography.titleSmall)
        }
    },
    sheetPeekHeight = 72.dp,
) { padding ->
    // Main content with padding
}
```

---

## 8. Loading States

**When to use:**
- `CircularProgressIndicator` — indeterminate operations (network calls, async work)
- `LinearProgressIndicator` — determinate progress (upload, multi-step onboarding) or indeterminate at screen top
- Shimmer/placeholder — skeleton screens while content loads; avoids spinner jarring

```kotlin
// Indeterminate circular
CircularProgressIndicator(
    color = MaterialTheme.colorScheme.primary,
    strokeWidth = 3.dp,
)

// Determinate circular
CircularProgressIndicator(
    progress = { uploadProgress },
    color = MaterialTheme.colorScheme.primary,
)

// Linear indeterminate (top of screen during refresh)
LinearProgressIndicator(
    modifier = Modifier.fillMaxWidth(),
    color = MaterialTheme.colorScheme.primary,
    trackColor = MaterialTheme.colorScheme.surfaceVariant,
)

// Shimmer placeholder — use Accompanist Placeholder or compose-shimmer library
// Example with compose-shimmer (io.github.valentinilk:compose-shimmer):
@Composable
fun ShimmerCard(modifier: Modifier = Modifier) {
    val shimmer = rememberShimmer(shimmerBounds = ShimmerBounds.Window)
    ElevatedCard(modifier = modifier) {
        Column(modifier = Modifier.padding(16.dp)) {
            Box(modifier = Modifier
                .fillMaxWidth(0.6f).height(16.dp)
                .shimmer(shimmer)
                .background(MaterialTheme.colorScheme.surfaceVariant, MaterialTheme.shapes.small))
            Spacer(modifier = Modifier.height(8.dp))
            Box(modifier = Modifier
                .fillMaxWidth().height(12.dp)
                .shimmer(shimmer)
                .background(MaterialTheme.colorScheme.surfaceVariant, MaterialTheme.shapes.small))
        }
    }
}

@Preview
@Composable
private fun LoadingPreview() {
    AppTheme {
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(16.dp)) {
            CircularProgressIndicator()
            Spacer(modifier = Modifier.height(16.dp))
            LinearProgressIndicator(modifier = Modifier.fillMaxWidth())
        }
    }
}
```

---

## 9. Empty States

**When to use:** When a list or content area has no items to display. Always provide an icon, a message, and when possible an action button to guide the user forward.

```kotlin
@Composable
fun EmptyState(
    icon: ImageVector,
    title: String,
    message: String,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .padding(horizontal = 32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            modifier = Modifier.size(64.dp),
            tint = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
        )
        if (actionLabel != null && onAction != null) {
            Spacer(modifier = Modifier.height(24.dp))
            Button(onClick = onAction) { Text(actionLabel) }
        }
    }
}

// Usage
EmptyState(
    icon = Icons.Default.Book,
    title = "No entries yet",
    message = "Start tracking your mood by adding your first entry.",
    actionLabel = "Add entry",
    onAction = onAddEntry,
)

@Preview(showBackground = true)
@Composable
private fun EmptyStatePreview() {
    AppTheme {
        EmptyState(
            icon = Icons.Default.Inbox,
            title = "Nothing here",
            message = "Your items will appear here once you add them.",
            actionLabel = "Get started",
            onAction = {},
        )
    }
}
```

---

## Anti-Patterns (Never Do)

- Raw color values: `Color(0xFF6200EE)` in composables — use `MaterialTheme.colorScheme.primary`
- Raw dp spacing: `Modifier.padding(16.dp)` as a magic number — define spacing constants
- Hardcoded text styles: `fontSize = 16.sp` — use `MaterialTheme.typography.bodyMedium`
- Missing `contentDescription` on icons used as interactive elements — always provide one
- `Column` + `verticalScroll` for long lists — use `LazyColumn` for performance
- Showing a `CircularProgressIndicator` without a timeout or error state — always handle failures
