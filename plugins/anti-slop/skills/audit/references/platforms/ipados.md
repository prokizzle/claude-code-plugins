# iPadOS rules

Load these together with `ios.md` when the app supports iPad (`TARGETED_DEVICE_FAMILY` contains `2`). They cover only what iPad adds.

The main tell is an iPhone app stretched to fill a large screen: the generator built one layout and never looked at it at another size.

## Slop tells

```bash
# Device checks and screen size used in place of the space the view really has
git grep -nE --untracked 'userInterfaceIdiom|UIDevice\.current\.model|UIScreen\.(main|screens)' -- '*.swift'
# Fixed widths that break in a narrow window or waste a wide one
git grep -nE --untracked '\.frame\((min|max)?[wW]idth: *[0-9]{3,}' -- '*.swift'
# Whether navigation and layout adapt at all
git grep -nE --untracked 'NavigationSplitView|sidebarAdaptable|horizontalSizeClass|ViewThatFits' -- '*.swift'
```

- One column of full-width rows or buttons across a 13-inch screen.
- Body text that runs the full width. Limit it to a readable measure, about 45 to 75 characters.
- A sheet or a full-screen push for content that belongs beside the list.
- An iPhone layout with an `if iPad` branch that only changes padding.
- Columns that are always three, whatever the window width.

Choose the layout from the size class or the available width, not from the device. An iPad window can be as narrow as a phone.

## Modernization

```bash
# Deprecated full-screen compatibility mode, in the plist or as a build setting
git grep -nE --untracked 'UIRequiresFullScreen' -- '*.plist' '*.pbxproj' '*.xcconfig' '*.yml' '*.swift'
# Supported orientations
git grep -nE --untracked 'UISupportedInterfaceOrientations' -- '*.plist' '*.pbxproj'
# Menu commands and shortcuts
git grep -nE --untracked 'CommandMenu|CommandGroup|\.commands|keyboardShortcut|UIKeyCommand' -- '*.swift'
```

- `UIRequiresFullScreen` is deprecated from iPadOS 26. With the iPadOS 27 SDK it no longer stops the system from resizing the app. Make every layout resize, support all orientations, then remove the key.
- If older systems still need the key, `UIRequiresFullScreenIgnoredStartingWithVersion` tells newer ones to ignore it. Its value is the first version that ignores the key.
- `UIScreen.screens` is deprecated from iOS 16 and `UIScreen.main` from iOS 26. Get the screen from the window scene.
- On iPadOS 26 and later, `.commands` also fills the iPad menu bar, so commands serve more than keyboard users.

## Quality checks

**Windows and resizing**

- [ ] No clipped or overlapping content from a phone-sized width to full screen, in both orientations.
- [ ] A resize keeps the selection, scroll position and unsaved text.
- [ ] The sidebar collapses in a narrow window, and the user can always get it back.
- [ ] If the app supports several windows, each has its own navigation state, and an edit in one appears in the others.
- [ ] Nothing assumes that the app is full screen or the only app visible.

**Keyboard and pointer**

- [ ] Frequent actions have a keyboard shortcut with a clear title, because titles appear in the menu bar and in the Command-key overlay.
- [ ] System shortcuts such as Command-C, Command-W and Command-F keep their usual meaning.
- [ ] Return, Escape, Tab and the arrow keys work in forms and lists.
- [ ] Custom controls respond to the pointer with `.hoverEffect` or `.onHover`. Standard buttons already do.
- [ ] Nothing is available only on hover, because touch users cannot reach it.
- [ ] Targets stay at least 44x44 pt. A pointer does not replace touch.

**Drag and drop**

```bash
git grep -nE --untracked 'Transferable|\.draggable\(|dropDestination|UIDragInteraction|UIDropInteraction' -- '*.swift'
```

- [ ] Content that people move between apps, such as text, images, files and links, can be dragged out and dropped in.
- [ ] A drop gives visible feedback and refuses types the app cannot read.
- [ ] Each drag action also has a menu or button alternative.

**External displays and Pencil**

- [ ] If the app supports an external display, that display shows something useful and not an accidental stretched copy.
- [ ] If the app supports Apple Pencil, scrolling and drawing do not compete for the same gesture.

## Usually not a finding

- No external display, Pencil or multi-window support in an app whose content does not need it. Mention it as an idea at most.
- A centered, width-limited single column for reading or for a short form. That is a correct use of the space.
- Size-class checks that switch between two real layouts.
