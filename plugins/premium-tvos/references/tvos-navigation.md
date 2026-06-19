# tvOS Navigation Patterns

Navigation architecture for Apple TV apps. The dominant pattern is horizontal shelves within a tab-based container.

> **Axiom skill:** `npx skills use CharlesWiltgen/Axiom@axiom-tvos` — invoke for WWDC navigation examples and Apple TV HIG deep dives.

## Step 0: Product Marketing Context

Check for `.agents/product-marketing-context.md`. If missing, invoke `npx skills use coreyhaines31/marketingskills@product-marketing-context` to create it. Navigation decisions depend on:
- **Content catalog size** — small catalogs use simple grids; large catalogs need shelves + sections
- **User workflows** — persona journeys determine tab structure and navigation depth
- **Competitive patterns** — how competitor tvOS apps organize content

Do not proceed without this file.

## Tab-Based Navigation (Top Level)

Every tvOS app uses a top-level `TabView` for primary sections. Tabs appear at the top of the screen.

```swift
TabView {
    HomeView()
        .tabItem { Label("Home", systemImage: "house") }

    SearchView()
        .tabItem { Label("Search", systemImage: "magnifyingglass") }

    LibraryView()
        .tabItem { Label("Library", systemImage: "rectangle.stack") }

    SettingsView()
        .tabItem { Label("Settings", systemImage: "gear") }
}
```

Rules:
- 3-5 tabs maximum (5 is the practical limit for TV)
- Tab bar auto-hides when focus moves into content
- Tab bar reappears when focus moves to the top of the screen

## Horizontal Shelves — The Dominant Pattern

Horizontal shelves (`LazyHGrid` / `ScrollView(.horizontal)`) are the primary browsing pattern on Apple TV. Every major streaming app uses this.

```swift
struct ShelfView: View {
    let title: String
    let items: [MediaItem]

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Text(title)
                .font(.title2)
                .padding(.leading, 60)

            ScrollView(.horizontal, showsIndicators: false) {
                LazyHStack(spacing: 40) {
                    ForEach(items) { item in
                        NavigationLink(value: item) {
                            PosterCard(item: item)
                        }
                        .buttonStyle(.card)
                    }
                }
                .padding(.horizontal, 60)
            }
        }
    }
}
```

### Shelf-of-Shelves (Vertical Scroll of Horizontal Shelves)

The standard content browse layout:

```swift
struct HomeView: View {
    var body: some View {
        ScrollView(.vertical) {
            LazyVStack(alignment: .leading, spacing: 60) {
                HeroBanner(items: featured)
                ShelfView(title: "Continue Watching", items: continueWatching)
                ShelfView(title: "Trending", items: trending)
                ShelfView(title: "New Releases", items: newReleases)
                ShelfView(title: "Recommended", items: recommended)
            }
        }
    }
}
```

## Hero Banner / Carousel

Full-width featured content at the top of the home screen:

```swift
struct HeroBanner: View {
    let items: [MediaItem]
    @State private var currentIndex = 0

    var body: some View {
        TabView(selection: $currentIndex) {
            ForEach(Array(items.enumerated()), id: \.element.id) { index, item in
                HeroBannerCard(item: item)
                    .tag(index)
            }
        }
        .tabViewStyle(.page)
        .frame(height: 500)
    }
}
```

## Grid Layouts

For browse screens, search results, and category views:

```swift
let columns = [
    GridItem(.adaptive(minimum: 300, maximum: 400), spacing: 40)
]

LazyVGrid(columns: columns, spacing: 40) {
    ForEach(items) { item in
        NavigationLink(value: item) {
            PosterCard(item: item)
        }
        .buttonStyle(.card)
    }
}
.padding(.horizontal, 60)
```

## Full-Screen Media Playback

Use `AVPlayerViewController` for video playback. It provides native transport controls, Siri Remote integration, and picture-in-picture.

```swift
import AVKit

struct PlayerView: UIViewControllerRepresentable {
    let url: URL

    func makeUIViewController(context: Context) -> AVPlayerViewController {
        let controller = AVPlayerViewController()
        controller.player = AVPlayer(url: url)
        controller.player?.play()
        return controller
    }

    func updateUIViewController(_ controller: AVPlayerViewController, context: Context) {}
}
```

Rules:
- Always use `AVPlayerViewController` — never build custom transport controls
- Support Play/Pause button on Siri Remote via native player
- Handle `.onPlayPauseCommand` only for non-video playback scenarios

## Top Shelf Extension

The Top Shelf appears when your app icon is on the top row of the Home Screen.

| Style | Use For | Image Size (@2x) |
|-------|---------|-------------------|
| `.inset` | Single row of wide hero images | 3880 x 1248 px |
| `.sectioned` | Multiple labeled rows of posters | 808 x 1216 px |

See `tvos-init.md` Step 3 for the `TVTopShelfContentProvider` implementation scaffold.

## tvOS Safe Area (Overscan)

tvOS applies a 60pt safe area inset from all edges. Content outside may be cropped on some displays.

- All interactive/text content must be within the 60pt safe area
- Background images CAN extend full bleed
- The system handles safe areas automatically for standard layouts

## Navigation Anti-Patterns

| Do NOT | Do Instead |
|--------|------------|
| Use sidebar navigation (iPad pattern) | Use top TabView for primary sections |
| Deep navigation hierarchies (>3 levels) | Flat: Tab > Shelf > Detail |
| Modal sheets for content browsing | Full-screen push navigation |
| Tiny grid items (<250pt wide) | Large poster cards (300-400pt) |
| Custom transport controls for video | Use AVPlayerViewController |
| Ignore overscan safe areas | Respect 60pt edge insets for content |
