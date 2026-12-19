---
name: design
description: Use when deciding how an interface should look, such as designing a new screen, page, app or design system, choosing or changing its visual direction, or critiquing the visual design of a screen. Covers web, Expo / React Native, SwiftUI and Compose. To clean AI-generated tells out of existing code and screens without a new direction, use makeover instead.
---

# Design

Give an interface one specific visual direction that fits its product, then hold every screen to it. Works for new screens and for critique of existing ones.

Generic output comes from skipping decisions: the library's palette, equal spacing, a centered hero, the same card three times. So make the decisions first, write them down, and then build.

## What outranks what

1. The user's brief.
2. An established brand or design system in the project. Extend it; do not replace it unless asked.
3. Platform conventions for navigation, settings, sign-in, permissions and text entry.
4. The defaults in this skill.

Accessibility floors are not traded for style: contrast, visible focus, reduced motion, text scaling.

If two reference files give different numbers, use the first of these that covers the case:

1. the column for the chosen strategy in `references/strategies.md`, section 3
2. `references/design-principles.md`
3. the file for the chosen platform
4. the other reference files

The radius column chosen in `references/tokens.md`, section 6, also replaces the default radii where the strategy sets none. No choice lifts the limits on how many radii, elevation levels and signature devices to use.

## Reference files

Read a file when its row applies, not all of them up front. Paths are relative to this skill's folder.

| File | Read it when |
|---|---|
| `references/strategies.md` | Choosing a direction, navigation style, or empty and loading states |
| `references/design-principles.md` | Critiquing a screen, or checking your own work before you finish |
| `references/tokens.md` | Creating or repairing colors, spacing, type, radius or elevation |
| `references/depth-and-motion.md` | Adding shadows, layers, blur, transitions or gestures |
| `references/platform-design/<platform>.md` | Writing code. Load only the one that matches |

Detect the platform from the project:

- **`expo`**: `expo` or `react-native` in `package.json`. Check this before web, because these projects contain React too.
- **`native`**: Swift files with SwiftUI, or Kotlin files with Compose.
- **`web`**: HTML, or a web framework. Its syntax assumes Tailwind and DaisyUI; on another stack, carry over the rules and keep the project's libraries.

If none matches, use the general files and say that no platform rules were loaded.

## Design something new

### 1. Learn the product

Find out from the request, the code and the existing screens:

- who uses this screen, and the one thing they came to do
- the real content: actual field names, typical lengths, the empty case and the worst case
- what already exists: tokens, components, fonts, brand assets
- which images and icons are really available

Ask only about what you cannot find and what would change the direction. Otherwise state your assumption and continue.

### 2. Choose a direction

Read `references/strategies.md` and pick one of its three strategies. Then make it specific to this product. Write this down in a few lines:

- **Strategy**, and the two facts about the product that decided it
- **Idea**: one sentence a designer could draw from. "A field notebook: ruled rows, handwritten-size numerals, ink on warm paper" is usable. "Clean, modern and minimal" is not.
- **Type**: the families, and the largest and body sizes
- **Color**: the neutral hue, the accent, and what the accent means
- **Signature**: the one device people will remember, and where it appears
- **Avoid**: two looks this must not resemble

Test it: if the same lines would suit a competitor's product, they are too vague. Rewrite them.

If the user asked to explore, offer two or three directions that differ in layout and type, not just in color, and say which you would choose. Otherwise pick one and continue.

Save the direction where the project keeps design decisions. If there is no such place, put it in your reply and offer to save it.

### 3. Set the tokens

Map the direction onto the project's existing tokens first. Read `references/tokens.md` if any are missing. Add only what this work needs; a single screen does not need a complete system.

### 4. Compose, then build

Decide the layout with real content before styling it. Choose what the eye lands on first, second and third, and show that with size, position and space before color or shadow.

Load the platform file and build. Include the states people will meet: loading, empty, error, long text, and the pressed, focused and disabled state of each control.

Do not invent metrics, testimonials, customer logos or claims to fill a layout. If content is missing, use a labelled placeholder and list it in your reply.

For images and icons, use what the project has or what the user supplies. If the design depends on artwork that does not exist, say what is needed, and choose a composition that holds up without it.

### 5. Check

See [Check the result](#check-the-result).

## Critique something that exists

1. **Look at it running** if you can: take screenshots at a small and a large size, in each theme. If you cannot, review the code or the supplied image, and say which parts you could not judge.
2. **State what the design is trying to do** in one sentence, including what already works. Keep those parts.
3. **Read `references/design-principles.md`** and compare. Run the searches in the platform file when you have the code. A match is a lead, not a verdict: open it and confirm it.
4. **Report findings in order of effect on the user.** For each, give the place, what is wrong, why it matters here, and the specific change. "Section gap and row gap are both 16, so the groups disappear; make the section gap 32" is useful. "Improve the spacing" is not.
5. **Name the cause.** Twenty findings often come from one missing decision, such as no direction or no type scale. Say so and fix that first.

Keep defects, such as failed contrast or a lost focus ring, apart from matters of taste.

If the user asked only for a critique, stop there. If they asked for a fix, confirm or write the direction as in step 2 above, then change shared tokens and components before individual screens. Keep behavior the same.

## Check the result

- View it at the sizes and in the themes it supports. On the web, include 320px wide. If you cannot run it, say it was not checked visually.
- Run the checklist in `references/design-principles.md` for what you touched.
- Measure contrast; do not estimate it. Go through the screen with the keyboard where there is one, and with reduced motion and large text turned on.
- Imagine the gradients, blur and decorative animation gone. If the screen no longer looks deliberate, fix the layout and type.
- Cover the logo. If the screen could belong to any product, return to the direction.

Finish with the direction, what changed, what you could not check, and what content or artwork is still needed.

## Related skills

These are optional; this skill works without them.

- `makeover` cleans up a whole codebase, including code patterns. Without it, work through the app screen by screen here.
- `audit` reports on the quality of a project without changing it. Without it, use the critique steps above.
- `humanize` rewrites interface copy. Without it, apply the copy section of `references/design-principles.md`.
