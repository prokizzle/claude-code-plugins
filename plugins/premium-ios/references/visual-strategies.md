# Visual Strategies Reference

Three visual strategies — editorial, spatial, cinematic — govern how every screen is composed. Strategy selection happens once during the `create` flow and propagates via `@Environment(\.strategyTokens)`. All code is production-ready Swift, iOS 17+.

Strategies decide density, hierarchy, imagery role, and chrome posture. They are **not** permission to add every premium-looking technique. Default to the most restrained expression that still fits the product.

---

## 1. Strategy Definitions

### Selection Criteria

| Signal | Editorial | Spatial | Cinematic |
|---|---|---|---|
| **Content type** | Magazine, lifestyle, content-rich | Utility, productivity, dashboard | Media, entertainment, storytelling |
| **User behavior** | Browse / discover | Organize / manage | Watch / immerse |
| **Screen density** | High — imagery + text | Medium — structured grids | Low — hero moments |
| **Imagery** | Full-bleed photography | Contained cards with depth | Full-screen video/stills |
| **Example apps** | Airbnb, Apple News, Pinterest | Things 3, Notion, Apple Reminders | Netflix, Spotify, Apple TV+ |

### Thinking-Graph Integration

During the `create` flow, strategy selection works as follows:

1. **Read context** — Load `product-marketing-context` from the thinking-graph to understand the product category, competitive landscape, and target persona.
2. **Evaluate signals** — Score each strategy against the criteria table above using the product's content type, expected user behavior, and imagery availability.
3. **Emit decision node** — Write a `visual-strategy-decision` node to the thinking-graph with the chosen strategy, rationale, and any per-screen overrides.
4. **Persist to vault** — Store `{ strategy: "editorial" | "spatial" | "cinematic" }` in the Obsidian vault under the project's knowledge folder so future sessions inherit the decision.

If the product straddles two strategies (e.g., a content app with heavy utility features), choose the dominant strategy for the shell (nav, tabs, chrome) and note per-screen overrides in the decision node.

Every strategy decision should also record:
- what remains plainly native because it already solves the problem well
- which two competitor apps the product should **not** resemble too closely
- whether the first shipped pass is restrained or expressive

---

## 2. VisualStrategy Enum

```swift
enum VisualStrategy: String, Codable, CaseIterable, Identifiable {
    case editorial
    case spatial
    case cinematic

    var id: String { rawValue }

    var displayName: String {
        switch self {
        case .editorial: return "Editorial"
        case .spatial: return "Spatial"
        case .cinematic: return "Cinematic"
        }
    }
}
```

---

## 3. StrategyTokens

The token names below are available techniques, not mandates. In production work, prefer the least expressive combination that still creates a clear product character.

```swift
struct StrategyTokens {
    let strategy: VisualStrategy
    let header: HeaderStyle
    let card: CardStyle
    let navChrome: NavChromeStyle
    let transition: TransitionStyle
    let search: SearchStyle
    let tab: TabStyle
    let collection: CollectionStyle
}

// MARK: - Token Types

enum HeaderStyle {
    case parallaxHero       // optional editorial accent — use only when imagery carries the screen
    case floatingGlass      // optional spatial accent — not a default for every productivity screen
    case morphingTitle      // cinematic accent — reserve for immersive flows
}

enum CardStyle {
    case magazineFullBleed  // editorial — use when imagery/content hierarchy earns it
    case floatingDepth      // spatial — use only when depth improves scanning
    case cleanStaggered     // cinematic — minimal rows with selective reveal
}

enum NavChromeStyle {
    case chromeless         // editorial — custom chrome only when it improves reading hierarchy
    case floatingBar        // spatial — glass bar is optional, not the house style
    case minimalMorphing    // cinematic — custom chrome for immersive flows
}

enum TransitionStyle {
    case heroExpand         // editorial — matchedGeometryEffect hero-to-detail
    case depthPush          // spatial — card lifts and pushes forward
    case crossDissolve      // cinematic — smooth fade between screens
}

enum SearchStyle {
    case overlayBlur        // editorial — full-screen overlay with blurred backdrop
    case expandingPill      // spatial — glass pill expands to full-screen
    case slideDown          // cinematic — field slides from top, results filter in-place
}

enum TabStyle {
    case standardTinted     // standard tab bar with brand tint
    case floatingPill       // floating pill bar above content
    case pageSwipe          // swipeable pages with drawer navigation
}

enum CollectionStyle {
    case magazineGrid       // editorial — full-width variable-height cards
    case floatingGrid       // spatial — cards with depth and tilt
    case staggeredList      // cinematic — clean rows with staggered reveal
}
```

### Default Token Sets

Treat these as starting points, not mandates. It is acceptable — often preferable — to keep native tabs, search, or navigation chrome even when the broader visual strategy is editorial, spatial, or cinematic.

```swift
extension StrategyTokens {
    static let editorial = StrategyTokens(
        strategy: .editorial,
        header: .parallaxHero,
        card: .magazineFullBleed,
        navChrome: .chromeless,
        transition: .heroExpand,
        search: .overlayBlur,
        tab: .standardTinted,
        collection: .magazineGrid
    )

    static let spatial = StrategyTokens(
        strategy: .spatial,
        header: .floatingGlass,
        card: .floatingDepth,
        navChrome: .floatingBar,
        transition: .depthPush,
        search: .expandingPill,
        tab: .floatingPill,
        collection: .floatingGrid
    )

    static let cinematic = StrategyTokens(
        strategy: .cinematic,
        header: .morphingTitle,
        card: .cleanStaggered,
        navChrome: .minimalMorphing,
        transition: .crossDissolve,
        search: .slideDown,
        tab: .pageSwipe,
        collection: .staggeredList
    )
}
```

---

## 4. Environment Injection

```swift
private struct StrategyTokensKey: EnvironmentKey {
    static let defaultValue = StrategyTokens.editorial
}

extension EnvironmentValues {
    var strategyTokens: StrategyTokens {
        get { self[StrategyTokensKey.self] }
        set { self[StrategyTokensKey.self] = newValue }
    }
}
```

Inject at the app root alongside `.environment(\.colors, themeManager.colorTokens)`:

```swift
@main
struct PremiumApp: App {
    @State private var themeManager = ThemeManager()
    let strategyTokens: StrategyTokens = .editorial // set during create flow

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environment(\.colors, themeManager.colorTokens)
                .environment(\.strategyTokens, strategyTokens)
        }
    }
}
```

---

## 5. Navigation Patterns

These are expressive reference implementations. Start with native `NavigationStack`, native toolbars, and standard tabs unless the screen clearly earns custom chrome.

### ScrollOffsetKey (shared by all nav layouts)

```swift
struct ScrollOffsetKey: PreferenceKey {
    static var defaultValue: CGFloat = 0
    static func reduce(value: inout CGFloat, nextValue: () -> CGFloat) {
        value = nextValue()
    }
}
```

### ChromelessNavContainer (strategy switcher)

```swift
struct ChromelessNavContainer<Content: View>: View {
    @Environment(\.strategyTokens) private var tokens
    let title: String
    let onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    var body: some View {
        switch tokens.header {
        case .parallaxHero:
            EditorialNavLayout(title: title, onBack: onBack, content: content)
        case .floatingGlass:
            SpatialNavLayout(title: title, onBack: onBack, content: content)
        case .morphingTitle:
            CinematicNavLayout(title: title, onBack: onBack, content: content)
        }
    }
}
```

### EditorialNavLayout — Parallax Hero Header

Full-bleed hero image with title overlay. Title fades on scroll. No system navigation bar. Custom back chevron with ultraThinMaterial circle. Hero height 320pt with parallax stretch and scroll effects. Gradient overlay for text legibility.

```swift
struct EditorialNavLayout<Content: View>: View {
    @Environment(\.colors) private var colors
    let title: String
    let onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @State private var scrollOffset: CGFloat = 0
    private let heroHeight: CGFloat = 320

    var body: some View {
        ZStack(alignment: .topLeading) {
            ScrollView {
                VStack(spacing: 0) {
                    // Parallax hero
                    GeometryReader { geo in
                        let minY = geo.frame(in: .named("editorialScroll")).minY
                        let stretch = max(minY, 0)
                        let parallax = min(minY, 0) * 0.3

                        ZStack(alignment: .bottomLeading) {
                            // Hero image placeholder — replace with AsyncImage or actual content
                            Rectangle()
                                .fill(colors.primary.gradient)
                                .frame(height: heroHeight + stretch)
                                .offset(y: parallax - stretch)

                            // Gradient overlay for text legibility
                            LinearGradient(
                                colors: [.clear, .black.opacity(0.6)],
                                startPoint: .top,
                                endPoint: .bottom
                            )
                            .frame(height: heroHeight * 0.5)

                            // Title over hero
                            Text(title)
                                .font(.system(size: 34, weight: .bold))
                                .foregroundStyle(.white)
                                .padding(.horizontal, Spacing.lg)
                                .padding(.bottom, Spacing.xl)
                                .opacity(titleOpacity)
                        }
                        .frame(height: heroHeight + stretch)
                        .clipped()
                        .background(
                            GeometryReader { inner in
                                Color.clear.preference(
                                    key: ScrollOffsetKey.self,
                                    value: inner.frame(in: .named("editorialScroll")).minY
                                )
                            }
                        )
                    }
                    .frame(height: heroHeight)

                    // Main content below hero
                    content()
                        .padding(.top, Spacing.lg)
                }
            }
            .coordinateSpace(name: "editorialScroll")
            .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }

            // Floating back button
            if let onBack {
                Button(action: onBack) {
                    Image(systemName: "chevron.left")
                        .font(.system(size: 17, weight: .semibold))
                        .foregroundStyle(.white)
                        .frame(width: 36, height: 36)
                        .background(.ultraThinMaterial, in: Circle())
                }
                .padding(.top, 54) // below status bar
                .padding(.leading, Spacing.lg)
            }
        }
        .ignoresSafeArea(edges: .top)
        .navigationBarHidden(true)
    }

    private var titleOpacity: Double {
        let threshold: CGFloat = 80
        let offset = -scrollOffset
        if offset < 0 { return 1 }
        return max(0, 1 - offset / threshold)
    }
}
```

### SpatialNavLayout — Floating Glass Title Bar

Translucent glass bar that gains opacity as user scrolls via `.ultraThinMaterial`. Transitions from rounded floating bar to full-width on scroll. Content padded below with 80pt top space.

```swift
struct SpatialNavLayout<Content: View>: View {
    @Environment(\.colors) private var colors
    let title: String
    let onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @State private var scrollOffset: CGFloat = 0
    private let barHeight: CGFloat = 52
    private let collapsedThreshold: CGFloat = 60

    var body: some View {
        ZStack(alignment: .top) {
            // Scrollable content
            ScrollView {
                content()
                    .padding(.top, 80)
                    .background(
                        GeometryReader { geo in
                            Color.clear.preference(
                                key: ScrollOffsetKey.self,
                                value: geo.frame(in: .named("spatialScroll")).minY
                            )
                        }
                    )
            }
            .coordinateSpace(name: "spatialScroll")
            .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }

            // Floating glass bar
            HStack(spacing: Spacing.md) {
                if let onBack {
                    Button(action: onBack) {
                        Image(systemName: "chevron.left")
                            .font(.system(size: 17, weight: .semibold))
                            .foregroundStyle(colors.foreground)
                    }
                }

                Text(title)
                    .font(.system(size: 17, weight: .semibold))
                    .foregroundStyle(colors.foreground)

                Spacer()
            }
            .padding(.horizontal, barHorizontalPadding)
            .frame(height: barHeight)
            .background(.ultraThinMaterial.opacity(materialOpacity))
            .clipShape(RoundedRectangle(cornerRadius: barCornerRadius, style: .continuous))
            .padding(.horizontal, barOuterPadding)
            .padding(.top, 50) // below status bar
            .animation(.spring(response: 0.3, dampingFraction: 0.8), value: scrollProgress)
        }
        .navigationBarHidden(true)
    }

    private var scrollProgress: CGFloat {
        let offset = -scrollOffset
        return min(max(offset / collapsedThreshold, 0), 1)
    }

    private var materialOpacity: Double {
        Double(scrollProgress)
    }

    private var barCornerRadius: CGFloat {
        let full: CGFloat = 26
        let collapsed: CGFloat = 0
        return full - (full - collapsed) * scrollProgress
    }

    private var barHorizontalPadding: CGFloat {
        Spacing.lg
    }

    private var barOuterPadding: CGFloat {
        let full: CGFloat = Spacing.lg
        return full * (1 - scrollProgress)
    }
}
```

### CinematicNavLayout — Minimal Morphing Title

Title scales from 1.0 to 0.7 based on scroll offset. Subtle animated back arrow. Clean, minimal chrome.

```swift
struct CinematicNavLayout<Content: View>: View {
    @Environment(\.colors) private var colors
    let title: String
    let onBack: (() -> Void)?
    @ViewBuilder let content: () -> Content

    @State private var scrollOffset: CGFloat = 0
    private let collapseDistance: CGFloat = 100

    var body: some View {
        VStack(spacing: 0) {
            // Morphing title bar
            HStack(alignment: .center) {
                if let onBack {
                    Button(action: onBack) {
                        Image(systemName: "arrow.left")
                            .font(.system(size: 16, weight: .medium))
                            .foregroundStyle(colors.foreground.opacity(0.7))
                            .scaleEffect(backArrowScale)
                    }
                    .animation(.easeOut(duration: 0.2), value: scrollProgress)
                }

                Text(title)
                    .font(.system(size: 34, weight: .bold))
                    .foregroundStyle(colors.foreground)
                    .scaleEffect(titleScale, anchor: .leading)
                    .animation(.easeOut(duration: 0.25), value: scrollProgress)

                Spacer()
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.top, Spacing.sm)
            .padding(.bottom, Spacing.md)

            // Scrollable content
            ScrollView {
                content()
                    .background(
                        GeometryReader { geo in
                            Color.clear.preference(
                                key: ScrollOffsetKey.self,
                                value: geo.frame(in: .named("cinematicScroll")).minY
                            )
                        }
                    )
            }
            .coordinateSpace(name: "cinematicScroll")
            .onPreferenceChange(ScrollOffsetKey.self) { scrollOffset = $0 }
        }
        .navigationBarHidden(true)
    }

    private var scrollProgress: CGFloat {
        let offset = -scrollOffset
        return min(max(offset / collapseDistance, 0), 1)
    }

    private var titleScale: CGFloat {
        1.0 - (0.3 * scrollProgress) // 1.0 → 0.7
    }

    private var backArrowScale: CGFloat {
        1.0 - (0.15 * scrollProgress) // subtle shrink
    }
}
```

### When Native Navigation Is Acceptable

Use standard `NavigationStack` with system navigation bar when the thinking-graph determines:

- **Deep utility screens** — Settings sub-pages, account management, forms where users expect standard iOS back behavior.
- **Standard iOS expectations** — Screens modeled after system apps (Settings, Mail compose) where custom chrome would feel foreign.
- **Purely functional screens** — Login, onboarding data entry, legal/terms — no brand differentiation needed.

Emit a `native-nav-override` node in the thinking-graph with the rationale when choosing native over chromeless.

---

## 6. Search Patterns

### StrategySearchContainer (strategy switcher)

```swift
struct StrategySearchContainer<Content: View>: View {
    @Environment(\.strategyTokens) private var tokens
    @Binding var isSearching: Bool
    @Binding var searchText: String
    @ViewBuilder let content: () -> Content

    var body: some View {
        switch tokens.search {
        case .overlayBlur:
            PremiumSearchOverlay(isSearching: $isSearching, searchText: $searchText, content: content)
        case .expandingPill:
            SpatialSearchPill(isSearching: $isSearching, searchText: $searchText, content: content)
        case .slideDown:
            CinematicSearchSlide(isSearching: $isSearching, searchText: $searchText, content: content)
        }
    }
}
```

### Editorial: PremiumSearchOverlay

Large search field in a ZStack overlay with blurred backdrop. Shows when triggered, hides content behind blur. Animated results list.

```swift
struct PremiumSearchOverlay<Content: View>: View {
    @Environment(\.colors) private var colors
    @Binding var isSearching: Bool
    @Binding var searchText: String
    @ViewBuilder let content: () -> Content
    @FocusState private var fieldFocused: Bool

    var body: some View {
        ZStack {
            content()
                .blur(radius: isSearching ? 10 : 0)
                .scaleEffect(isSearching ? 0.95 : 1)
                .animation(.spring(response: 0.35, dampingFraction: 0.8), value: isSearching)
                .allowsHitTesting(!isSearching)

            if isSearching {
                Color.black.opacity(0.3)
                    .ignoresSafeArea()
                    .onTapGesture { dismissSearch() }
                    .transition(.opacity)

                VStack(spacing: Spacing.lg) {
                    // Large search field
                    HStack(spacing: Spacing.md) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 20, weight: .medium))
                            .foregroundStyle(colors.foregroundSecondary)

                        TextField("Search...", text: $searchText)
                            .font(.system(size: 20))
                            .focused($fieldFocused)

                        if !searchText.isEmpty {
                            Button { searchText = "" } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .foregroundStyle(colors.foregroundSecondary)
                            }
                        }

                        Button("Cancel") { dismissSearch() }
                            .font(.system(size: 16, weight: .medium))
                            .foregroundStyle(colors.primary)
                    }
                    .padding(Spacing.lg)
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .padding(.horizontal, Spacing.lg)

                    // Results area — populate with your search results
                    ScrollView {
                        LazyVStack(spacing: Spacing.md) {
                            // Results go here with .staggered(index:) modifier
                        }
                        .padding(.horizontal, Spacing.lg)
                    }

                    Spacer()
                }
                .padding(.top, 60)
                .transition(.opacity.combined(with: .move(edge: .top)))
            }
        }
        .animation(.spring(response: 0.4, dampingFraction: 0.85), value: isSearching)
        .onChange(of: isSearching) { _, newValue in
            if newValue { fieldFocused = true }
        }
    }

    private func dismissSearch() {
        fieldFocused = false
        searchText = ""
        isSearching = false
    }
}
```

### Spatial: Glass Pill Search

Glass pill that expands to full-screen search with spring animation.

```swift
struct SpatialSearchPill<Content: View>: View {
    @Environment(\.colors) private var colors
    @Binding var isSearching: Bool
    @Binding var searchText: String
    @ViewBuilder let content: () -> Content
    @Namespace private var searchNamespace
    @FocusState private var fieldFocused: Bool

    var body: some View {
        ZStack(alignment: .top) {
            content()
                .allowsHitTesting(!isSearching)

            if !isSearching {
                // Collapsed pill
                Button { withAnimation(.spring(response: 0.4, dampingFraction: 0.8)) { isSearching = true } } label: {
                    HStack(spacing: Spacing.sm) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 14, weight: .medium))
                        Text("Search")
                            .font(.system(size: 14, weight: .medium))
                    }
                    .foregroundStyle(colors.foregroundSecondary)
                    .padding(.horizontal, Spacing.lg)
                    .padding(.vertical, Spacing.md)
                    .background(.ultraThinMaterial, in: Capsule())
                    .matchedGeometryEffect(id: "searchContainer", in: searchNamespace)
                }
                .padding(.top, 54)
            } else {
                // Expanded full-screen search
                VStack(spacing: Spacing.lg) {
                    HStack(spacing: Spacing.md) {
                        Image(systemName: "magnifyingglass")
                            .font(.system(size: 16, weight: .medium))
                            .foregroundStyle(colors.foregroundSecondary)

                        TextField("Search...", text: $searchText)
                            .font(.system(size: 17))
                            .focused($fieldFocused)

                        Button {
                            withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) {
                                fieldFocused = false
                                searchText = ""
                                isSearching = false
                            }
                        } label: {
                            Image(systemName: "xmark.circle.fill")
                                .foregroundStyle(colors.foregroundSecondary)
                        }
                    }
                    .padding(Spacing.lg)
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .matchedGeometryEffect(id: "searchContainer", in: searchNamespace)
                    .padding(.horizontal, Spacing.lg)

                    // Results
                    ScrollView {
                        LazyVStack(spacing: Spacing.md) {
                            // Results go here
                        }
                        .padding(.horizontal, Spacing.lg)
                    }

                    Spacer()
                }
                .padding(.top, 54)
                .background(colors.background.ignoresSafeArea())
                .transition(.opacity)
            }
        }
        .onChange(of: isSearching) { _, newValue in
            if newValue {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { fieldFocused = true }
            }
        }
    }
}
```

### Cinematic: Slide-Down Search

Field slides down from top. Results filter in-place with staggered fade.

```swift
struct CinematicSearchSlide<Content: View>: View {
    @Environment(\.colors) private var colors
    @Binding var isSearching: Bool
    @Binding var searchText: String
    @ViewBuilder let content: () -> Content
    @FocusState private var fieldFocused: Bool

    var body: some View {
        VStack(spacing: 0) {
            // Slide-down search field
            if isSearching {
                HStack(spacing: Spacing.md) {
                    Image(systemName: "magnifyingglass")
                        .font(.system(size: 16, weight: .medium))
                        .foregroundStyle(colors.foregroundSecondary)

                    TextField("Search...", text: $searchText)
                        .font(.system(size: 17))
                        .focused($fieldFocused)

                    Button {
                        fieldFocused = false
                        searchText = ""
                        withAnimation(.easeOut(duration: 0.25)) { isSearching = false }
                    } label: {
                        Text("Cancel")
                            .font(.system(size: 15, weight: .medium))
                            .foregroundStyle(colors.primary)
                    }
                }
                .padding(.horizontal, Spacing.lg)
                .padding(.vertical, Spacing.md)
                .background(colors.surface)
                .transition(.move(edge: .top).combined(with: .opacity))
            }

            // Content — results filter in-place
            content()
        }
        .animation(.easeOut(duration: 0.3), value: isSearching)
        .onChange(of: isSearching) { _, newValue in
            if newValue {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { fieldFocused = true }
            }
        }
    }
}
```

### When Native `.searchable` Is Acceptable

Use the standard SwiftUI `.searchable(text:)` modifier when:

- **Utility lists** — Simple data lists where users expect system search behavior (contacts, file browsers).
- **Settings search** — Filtering through preference items.
- **Any screen already using native NavigationStack** — Mixing chromeless search with system nav creates inconsistency.

---

## 7. Collection Patterns

### StrategyCollectionContainer (strategy switcher)

```swift
struct StrategyCollectionContainer<Item: Identifiable, ItemView: View>: View {
    @Environment(\.strategyTokens) private var tokens
    let items: [Item]
    @ViewBuilder let itemView: (Item, Int) -> ItemView

    var body: some View {
        switch tokens.collection {
        case .magazineGrid:
            EditorialCollection(items: items, itemView: itemView)
        case .floatingGrid:
            SpatialCollection(items: items, itemView: itemView)
        case .staggeredList:
            CinematicCollection(items: items, itemView: itemView)
        }
    }
}
```

### Editorial: Magazine Collection

Full-width cards with hero images. Variable heights for magazine feel. `matchedGeometryEffect` for detail transitions.

```swift
struct EditorialCollection<Item: Identifiable, ItemView: View>: View {
    @Environment(\.colors) private var colors
    let items: [Item]
    @ViewBuilder let itemView: (Item, Int) -> ItemView
    @Namespace private var collectionNamespace

    var body: some View {
        LazyVStack(spacing: Spacing.lg) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                itemView(item, index)
                    .frame(maxWidth: .infinity)
                    .frame(minHeight: magazineHeight(for: index))
                    .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg, style: .continuous))
                    .matchedGeometryEffect(id: item.id, in: collectionNamespace)
                    .staggered(index: index)
            }
        }
        .padding(.horizontal, Spacing.lg)
    }

    private func magazineHeight(for index: Int) -> CGFloat {
        // Alternating heights for magazine rhythm
        let heights: [CGFloat] = [280, 200, 240, 180]
        return heights[index % heights.count]
    }
}
```

### Spatial: Floating Depth Collection

Cards with depth driven by scroll position. `rotation3DEffect` for parallax tilt.

```swift
struct SpatialCollection<Item: Identifiable, ItemView: View>: View {
    @Environment(\.colors) private var colors
    let items: [Item]
    @ViewBuilder let itemView: (Item, Int) -> ItemView

    var body: some View {
        LazyVStack(spacing: Spacing.xl) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                FloatingCard(index: index) {
                    itemView(item, index)
                }
            }
        }
        .padding(.horizontal, Spacing.lg)
    }
}

struct FloatingCard<Content: View>: View {
    @Environment(\.colors) private var colors
    let index: Int
    @ViewBuilder let content: () -> Content
    @State private var cardOffset: CGFloat = 0

    var body: some View {
        content()
            .padding(Spacing.lg)
            .frame(maxWidth: .infinity)
            .background(
                RoundedRectangle(cornerRadius: CornerRadius.lg, style: .continuous)
                    .fill(.ultraThinMaterial)
                    .shadow(color: .black.opacity(0.12), radius: 12, y: 6)
            )
            .rotation3DEffect(
                .degrees(tiltAngle),
                axis: (x: 1, y: 0, z: 0),
                perspective: 0.5
            )
            .background(
                GeometryReader { geo in
                    Color.clear.preference(
                        key: ScrollOffsetKey.self,
                        value: geo.frame(in: .global).midY
                    )
                }
            )
            .onPreferenceChange(ScrollOffsetKey.self) { cardOffset = $0 }
            .staggered(index: index)
    }

    private var tiltAngle: Double {
        let screenMid: CGFloat = UIScreen.main.bounds.height / 2
        let distance = (cardOffset - screenMid) / screenMid
        return Double(distance) * 3 // subtle 3-degree tilt
    }
}
```

### Cinematic: Staggered List Collection

Clean rows with `.staggered(index:)` reveal on appearance. Scale on press for tactile feedback.

```swift
struct CinematicCollection<Item: Identifiable, ItemView: View>: View {
    @Environment(\.colors) private var colors
    let items: [Item]
    @ViewBuilder let itemView: (Item, Int) -> ItemView

    var body: some View {
        LazyVStack(spacing: Spacing.md) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                CinematicRow(index: index) {
                    itemView(item, index)
                }
            }
        }
        .padding(.horizontal, Spacing.lg)
    }
}

struct CinematicRow<Content: View>: View {
    let index: Int
    @ViewBuilder let content: () -> Content
    @State private var isPressed = false

    var body: some View {
        content()
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(Spacing.lg)
            .background(
                RoundedRectangle(cornerRadius: CornerRadius.md, style: .continuous)
                    .fill(Color(.secondarySystemBackground))
            )
            .scaleEffect(isPressed ? 0.97 : 1)
            .animation(.spring(response: 0.25, dampingFraction: 0.7), value: isPressed)
            .onLongPressGesture(minimumDuration: .infinity, pressing: { pressing in
                isPressed = pressing
            }, perform: {})
            .staggered(index: index)
    }
}
```

### When Native `List` Is Acceptable

Use standard SwiftUI `List` when:

- **Data-heavy utility screens** — Screens with many items where performance matters more than visual flair (large datasets, paginated API responses).
- **System-pattern screens** — Inbox, notifications, file browsers where users expect swipe actions and native List behavior.
- **Accessibility priority** — Screens where VoiceOver and Dynamic Type support must be bulletproof with minimal custom layout.

---

## 8. Settings Patterns

### BrandedSettingsCard

All three strategies use `BrandedSettingsCard` for settings screens. Preference groups are styled cards rather than plain `List` sections. Profile hero at top. Live theme preview.

```swift
struct BrandedSettingsView: View {
    @Environment(\.colors) private var colors
    @Environment(\.strategyTokens) private var tokens

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                // Profile hero
                SettingsProfileHero()

                // Preference groups as branded cards
                BrandedSettingsCard(title: "Appearance") {
                    // Live theme preview
                    SettingsThemePreview()
                    SettingsRow(icon: "paintbrush", title: "Theme", value: "Ocean")
                    SettingsRow(icon: "textformat.size", title: "Text Size", value: "Medium")
                }

                BrandedSettingsCard(title: "Notifications") {
                    SettingsToggleRow(icon: "bell", title: "Push Notifications", isOn: .constant(true))
                    SettingsToggleRow(icon: "envelope", title: "Email Digest", isOn: .constant(false))
                }

                BrandedSettingsCard(title: "Account") {
                    SettingsRow(icon: "person", title: "Profile", value: "")
                    SettingsRow(icon: "lock", title: "Privacy", value: "")
                    SettingsRow(icon: "arrow.right.square", title: "Sign Out", value: "")
                }
            }
            .padding(Spacing.lg)
        }
    }
}

struct SettingsProfileHero: View {
    @Environment(\.colors) private var colors

    var body: some View {
        VStack(spacing: Spacing.md) {
            Circle()
                .fill(colors.primary.gradient)
                .frame(width: 80, height: 80)
                .overlay {
                    Text("NP") // initials
                        .font(.system(size: 28, weight: .bold))
                        .foregroundStyle(.white)
                }

            Text("Nick Prokesch")
                .font(.system(size: 20, weight: .semibold))
                .foregroundStyle(colors.foreground)

            Text("Premium Member")
                .font(.system(size: 14))
                .foregroundStyle(colors.foregroundSecondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.xl)
    }
}

struct BrandedSettingsCard<Content: View>: View {
    @Environment(\.colors) private var colors
    let title: String
    @ViewBuilder let content: () -> Content

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Text(title)
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(colors.foregroundSecondary)
                .textCase(.uppercase)
                .tracking(0.5)
                .padding(.leading, Spacing.xs)

            VStack(spacing: 0) {
                content()
            }
            .background(
                RoundedRectangle(cornerRadius: CornerRadius.lg, style: .continuous)
                    .fill(colors.surface)
            )
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.lg, style: .continuous))
            .elevation(ShadowTokens.level1)
        }
    }
}

struct SettingsRow: View {
    @Environment(\.colors) private var colors
    let icon: String
    let title: String
    let value: String

    var body: some View {
        HStack {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(colors.primary)
                .frame(width: 28)

            Text(title)
                .font(.system(size: 16))
                .foregroundStyle(colors.foreground)

            Spacer()

            if !value.isEmpty {
                Text(value)
                    .font(.system(size: 15))
                    .foregroundStyle(colors.foregroundSecondary)
            }

            Image(systemName: "chevron.right")
                .font(.system(size: 13, weight: .semibold))
                .foregroundStyle(colors.foregroundSecondary.opacity(0.5))
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }
}

struct SettingsToggleRow: View {
    @Environment(\.colors) private var colors
    let icon: String
    let title: String
    @Binding var isOn: Bool

    var body: some View {
        HStack {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(colors.primary)
                .frame(width: 28)

            Text(title)
                .font(.system(size: 16))
                .foregroundStyle(colors.foreground)

            Spacer()

            Toggle("", isOn: $isOn)
                .tint(colors.primary)
                .labelsHidden()
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }
}

struct SettingsThemePreview: View {
    @Environment(\.colors) private var colors

    var body: some View {
        HStack(spacing: Spacing.md) {
            ForEach(["primary", "secondary", "accent"], id: \.self) { name in
                let color: Color = {
                    switch name {
                    case "primary": return colors.primary
                    case "secondary": return colors.secondary
                    default: return colors.accent
                    }
                }()
                RoundedRectangle(cornerRadius: 8, style: .continuous)
                    .fill(color)
                    .frame(height: 40)
            }
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }
}
```

### When Native Settings List Is Acceptable

Use standard SwiftUI `List` with `Section` for settings when:

- **System-like preference screens** — Deep in the navigation hierarchy where users expect standard iOS settings behavior.
- **Dense boolean toggles** — Screens that are mostly toggles with no brand differentiation value.
- **Accessibility settings** — System-style list provides better default accessibility support.

---

## 9. Dashboard Patterns

### Editorial: Full-Bleed Metric Cards

Full-bleed metric cards with background images. Horizontal swipe via `ScrollView(.horizontal)`.

```swift
struct EditorialDashboard: View {
    @Environment(\.colors) private var colors
    let metrics: [DashboardMetric]

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xl) {
            Text("Dashboard")
                .font(.system(size: 28, weight: .bold))
                .foregroundStyle(colors.foreground)
                .padding(.horizontal, Spacing.lg)

            // Horizontal swipeable metric cards
            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(spacing: Spacing.lg) {
                    ForEach(Array(metrics.enumerated()), id: \.element.id) { index, metric in
                        EditorialMetricCard(metric: metric)
                            .containerRelativeFrame(.horizontal, count: 1, spacing: Spacing.lg)
                            .staggered(index: index)
                    }
                }
                .scrollTargetLayout()
                .padding(.horizontal, Spacing.lg)
            }
            .scrollTargetBehavior(.viewAligned)
        }
    }
}

struct EditorialMetricCard: View {
    @Environment(\.colors) private var colors
    let metric: DashboardMetric

    var body: some View {
        ZStack(alignment: .bottomLeading) {
            // Background image or gradient
            RoundedRectangle(cornerRadius: CornerRadius.xl, style: .continuous)
                .fill(colors.primary.gradient)
                .frame(height: 200)

            LinearGradient(
                colors: [.clear, .black.opacity(0.5)],
                startPoint: .top,
                endPoint: .bottom
            )
            .clipShape(RoundedRectangle(cornerRadius: CornerRadius.xl, style: .continuous))

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(metric.title)
                    .font(.system(size: 14, weight: .medium))
                    .foregroundStyle(.white.opacity(0.8))

                Text(metric.value)
                    .font(.system(size: 36, weight: .bold))
                    .foregroundStyle(.white)

                if let subtitle = metric.subtitle {
                    Text(subtitle)
                        .font(.system(size: 13))
                        .foregroundStyle(.white.opacity(0.7))
                }
            }
            .padding(Spacing.xl)
        }
    }
}

struct DashboardMetric: Identifiable {
    let id = UUID()
    let title: String
    let value: String
    let subtitle: String?
}
```

### Spatial: Translucent Dashboard Cards

Translucent cards over ambient background. Glass material depth.

```swift
struct SpatialDashboard: View {
    @Environment(\.colors) private var colors
    let metrics: [DashboardMetric]

    var body: some View {
        ZStack {
            // Ambient background
            colors.primary.opacity(0.05)
                .ignoresSafeArea()

            ScrollView {
                LazyVGrid(columns: [
                    GridItem(.flexible(), spacing: Spacing.lg),
                    GridItem(.flexible(), spacing: Spacing.lg)
                ], spacing: Spacing.lg) {
                    ForEach(Array(metrics.enumerated()), id: \.element.id) { index, metric in
                        StrategyDashboardCard(metric: metric)
                            .staggered(index: index)
                    }
                }
                .padding(Spacing.lg)
            }
        }
    }
}

struct StrategyDashboardCard: View {
    @Environment(\.colors) private var colors
    let metric: DashboardMetric

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.md) {
            Text(metric.title)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(colors.foregroundSecondary)

            Text(metric.value)
                .font(.system(size: 28, weight: .bold))
                .foregroundStyle(colors.foreground)

            if let subtitle = metric.subtitle {
                Text(subtitle)
                    .font(.system(size: 12))
                    .foregroundStyle(colors.foregroundSecondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(Spacing.lg)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: CornerRadius.lg, style: .continuous))
        .elevation(ShadowTokens.level2)
    }
}
```

### Cinematic: Animated Counter Dashboard

Animated counters with `.contentTransition(.numericText())`. Staggered reveal.

```swift
struct CinematicDashboard: View {
    @Environment(\.colors) private var colors
    let metrics: [DashboardMetric]

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                ForEach(Array(metrics.enumerated()), id: \.element.id) { index, metric in
                    CinematicMetricRow(metric: metric, index: index)
                }
            }
            .padding(Spacing.lg)
        }
    }
}

struct CinematicMetricRow: View {
    @Environment(\.colors) private var colors
    let metric: DashboardMetric
    let index: Int
    @State private var displayValue: String = "0"

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text(metric.title)
                .font(.system(size: 13, weight: .medium))
                .foregroundStyle(colors.foregroundSecondary)
                .textCase(.uppercase)
                .tracking(1)

            Text(displayValue)
                .font(.system(size: 44, weight: .bold, design: .rounded))
                .foregroundStyle(colors.foreground)
                .contentTransition(.numericText())

            if let subtitle = metric.subtitle {
                Text(subtitle)
                    .font(.system(size: 14))
                    .foregroundStyle(colors.foregroundSecondary)
            }

            Divider()
                .padding(.top, Spacing.md)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .staggered(index: index)
        .onAppear {
            withAnimation(.easeOut(duration: 0.6).delay(Double(index) * 0.1)) {
                displayValue = metric.value
            }
        }
    }
}
```

### When Native Dashboard Is Acceptable

Thinking-graph may decide a simple native layout (e.g. `LazyVGrid` with `PremiumCard`) fits when:
- The dashboard is a secondary/buried screen, not the app's main surface
- Metrics are supplementary, not the core experience
- The app is utility-focused with no competitive need for visual differentiation in metrics

Record the decision: `"Dashboard: native grid — [reasoning]"`

---

## 10. Empty State Patterns

### StrategyEmptyState

All strategies use the same empty state component. Never use a bare SF Symbol — always provide rich visual feedback through OmniLottie animation, Nova Canvas illustration, or native `FloatingParticles` as fallback.

```swift
struct StrategyEmptyState: View {
    @Environment(\.colors) private var colors
    let title: String
    let message: String
    let animationType: EmptyStateAnimation
    let action: (() -> Void)?
    let actionTitle: String?

    init(
        title: String,
        message: String,
        animation: EmptyStateAnimation = .particles,
        actionTitle: String? = nil,
        action: (() -> Void)? = nil
    ) {
        self.title = title
        self.message = message
        self.animationType = animation
        self.action = action
        self.actionTitle = actionTitle
    }

    var body: some View {
        VStack(spacing: Spacing.xl) {
            Spacer()

            // Visual — never a bare SF Symbol
            switch animationType {
            case .omniLottie(let name):
                // Use OmniLottie component (see omnilottie.md)
                OmniLottieView(name: name)
                    .frame(width: 200, height: 200)

            case .novaCanvas(let imageURL):
                // Nova Canvas generated illustration
                AsyncImage(url: imageURL) { image in
                    image.resizable().scaledToFit()
                } placeholder: {
                    FloatingParticles(count: 15, color: colors.primary)
                }
                .frame(width: 200, height: 200)

            case .particles:
                // Native fallback — always available
                FloatingParticles(count: 20, color: colors.primary.opacity(0.6))
                    .frame(width: 200, height: 200)
            }

            VStack(spacing: Spacing.sm) {
                Text(title)
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(colors.foreground)
                    .multilineTextAlignment(.center)

                Text(message)
                    .font(.system(size: 15))
                    .foregroundStyle(colors.foregroundSecondary)
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, Spacing.xxl)
            }

            if let action, let actionTitle {
                Button(action: action) {
                    Text(actionTitle)
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundStyle(.white)
                        .padding(.horizontal, Spacing.xxl)
                        .padding(.vertical, Spacing.md)
                        .background(colors.primary, in: Capsule())
                }
            }

            Spacer()
        }
        .frame(maxWidth: .infinity)
    }
}

enum EmptyStateAnimation {
    case omniLottie(name: String)
    case novaCanvas(imageURL: URL)
    case particles
}
```

### When a Simple Empty State Is Acceptable

Thinking-graph may decide a minimal empty state (text-only or small icon + text) fits when:
- The empty state is for a transient condition (e.g. loading finished with no results)
- The screen is a secondary utility view, not a key user moment
- The app has no OmniLottie or Nova Canvas assets configured yet (early development)

Even in these cases, avoid a bare SF Symbol with no context. At minimum use `FloatingParticles` as ambient background.

Record the decision: `"Empty state for [screen]: minimal — [reasoning]"`

---

## 11. Tab Patterns

### Strategy Tab Decision Criteria

The thinking-graph evaluates these signals to choose a tab style:

| Signal | Standard Tinted | Floating Pill | Page Swipe/Drawer |
|---|---|---|---|
| **Number of sections** | 3-5 | 2-4 | 2-3 |
| **Content type** | Mixed utility + content | Homogeneous content | Long-form / immersive |
| **Competitive need** | Familiar / safe | Differentiated | Bold / unique |
| **Theme compatibility** | Works with any theme | Best with spatial strategy | Best with cinematic |
| **Standard tabs look good** | Yes — use them | No — too plain for the brand | No — tabs compete with content |

### StrategyTabContainer

```swift
struct StrategyTabContainer<Content: View>: View {
    @Environment(\.strategyTokens) private var tokens

    let tabs: [TabItem]
    @Binding var selectedTab: Int
    @ViewBuilder let content: (Int) -> Content

    var body: some View {
        switch tokens.tab {
        case .standardTinted:
            StandardTintedTabs(tabs: tabs, selectedTab: $selectedTab, content: content)
        case .floatingPill:
            FloatingPillTabs(tabs: tabs, selectedTab: $selectedTab, content: content)
        case .pageSwipe:
            PageSwipeTabs(tabs: tabs, selectedTab: $selectedTab, content: content)
        }
    }
}

struct TabItem: Identifiable {
    let id: Int
    let title: String
    let icon: String
}
```

### Standard Tinted Tabs

Standard `TabView` with brand tint color applied.

```swift
struct StandardTintedTabs<Content: View>: View {
    @Environment(\.colors) private var colors
    let tabs: [TabItem]
    @Binding var selectedTab: Int
    @ViewBuilder let content: (Int) -> Content

    var body: some View {
        TabView(selection: $selectedTab) {
            ForEach(tabs) { tab in
                content(tab.id)
                    .tabItem {
                        Image(systemName: tab.icon)
                        Text(tab.title)
                    }
                    .tag(tab.id)
            }
        }
        .tint(colors.primary)
    }
}
```

### Floating Pill Tabs

Floating pill bar above content. Capsule-shaped selection indicator with spring animation.

```swift
struct FloatingPillTabs<Content: View>: View {
    @Environment(\.colors) private var colors
    let tabs: [TabItem]
    @Binding var selectedTab: Int
    @ViewBuilder let content: (Int) -> Content
    @Namespace private var tabNamespace

    var body: some View {
        ZStack(alignment: .bottom) {
            // Content
            content(selectedTab)
                .frame(maxWidth: .infinity, maxHeight: .infinity)

            // Floating pill bar
            HStack(spacing: Spacing.xs) {
                ForEach(tabs) { tab in
                    Button {
                        withAnimation(.spring(response: 0.3, dampingFraction: 0.75)) {
                            selectedTab = tab.id
                        }
                        HapticManager.selection()
                    } label: {
                        VStack(spacing: 2) {
                            Image(systemName: tab.icon)
                                .font(.system(size: 18, weight: selectedTab == tab.id ? .semibold : .regular))
                            Text(tab.title)
                                .font(.system(size: 10, weight: .medium))
                        }
                        .foregroundStyle(selectedTab == tab.id ? colors.primary : colors.foregroundSecondary)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, Spacing.sm)
                        .background {
                            if selectedTab == tab.id {
                                Capsule()
                                    .fill(colors.primary.opacity(0.12))
                                    .matchedGeometryEffect(id: "tabIndicator", in: tabNamespace)
                            }
                        }
                    }
                }
            }
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.sm)
            .background(.ultraThinMaterial, in: Capsule())
            .elevation(ShadowTokens.level3)
            .padding(.horizontal, Spacing.xxl)
            .padding(.bottom, Spacing.sm)
        }
    }
}
```

### Page Swipe Tabs

Swipeable pages with a minimal top segment control. Gesture-driven tab switching.

```swift
struct PageSwipeTabs<Content: View>: View {
    @Environment(\.colors) private var colors
    let tabs: [TabItem]
    @Binding var selectedTab: Int
    @ViewBuilder let content: (Int) -> Content
    @Namespace private var pageNamespace

    var body: some View {
        VStack(spacing: 0) {
            // Minimal segment control
            HStack(spacing: 0) {
                ForEach(tabs) { tab in
                    Button {
                        withAnimation(.spring(response: 0.35, dampingFraction: 0.8)) {
                            selectedTab = tab.id
                        }
                    } label: {
                        Text(tab.title)
                            .font(.system(size: 15, weight: selectedTab == tab.id ? .semibold : .regular))
                            .foregroundStyle(selectedTab == tab.id ? colors.foreground : colors.foregroundSecondary)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, Spacing.md)
                            .overlay(alignment: .bottom) {
                                if selectedTab == tab.id {
                                    Rectangle()
                                        .fill(colors.primary)
                                        .frame(height: 2)
                                        .matchedGeometryEffect(id: "pageIndicator", in: pageNamespace)
                                }
                            }
                    }
                }
            }
            .padding(.horizontal, Spacing.lg)

            Divider()

            // Swipeable content
            TabView(selection: $selectedTab) {
                ForEach(tabs) { tab in
                    content(tab.id)
                        .tag(tab.id)
                }
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .animation(.spring(response: 0.35, dampingFraction: 0.85), value: selectedTab)
        }
    }
}
```

### When Native Tab Bar Is Acceptable

Thinking-graph should emit a decision node for the tab style choice:

Record the decision: `"Tab style: [standard|floating pill|page swipe] — [reasoning]"`

Standard `TabView` with `.tint(colors.primary)` is acceptable when:
- The app has 4-5 distinct utility sections (standard is most usable)
- Target users expect familiar iOS navigation (older demographic, enterprise)
- The tab bar is not part of the brand identity — it's functional chrome
- Standard tabs already look good with the chosen theme and Liquid Glass

---

## 12. CornerRadius Tokens

Referenced by collection and card patterns above. Defined here for convenience (also in native-design-tokens.md):

```swift
enum CornerRadius {
    static let sm: CGFloat = 8
    static let md: CGFloat = 12
    static let lg: CGFloat = 16
    static let xl: CGFloat = 24
}
```
