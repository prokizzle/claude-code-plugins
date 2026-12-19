# Web rules

Apply after the general rules. Read `package.json` first to learn the framework and its version. Use the general web sections for every site, and only the framework section that matches. No framework, styling library, database or host is required.

A match is a candidate, not a finding: read the code before you report it.

## Slop tells

```bash
# Default gradient look
git grep -nE --untracked '(from|via|to)-(purple|violet|indigo|fuchsia|pink|blue)-[0-9]+|linear-gradient\(' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html' '*.css'
# Raw palette classes that bypass the project's tokens
git grep -nE --untracked '(bg|text|border)-(blue|gray|slate|zinc|red|green)-[0-9]{2,3}' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# One-off pixel values
git grep -nE --untracked '[a-z]-\[[0-9.]+(px|rem)\]' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# The same responsive grid everywhere
git grep -nE --untracked 'md:grid-cols-2.*lg:grid-cols-3' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# Blur and glow
git grep -nE --untracked 'backdrop-blur|blur-(2|3)xl|bg-clip-text' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# Clickable elements that are not buttons or links: tag and handler on one line
git grep -nE --untracked '<(div|span)([^>]|=>)*(on:?[cC]lick|@click|role="button")' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# The same, with the attributes on their own lines
git grep -nE --untracked -A8 '<(div|span)([^>]|=>)*$' -- '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html' | grep -E '(on:?[cC]lick|@click|role="button")'
```

The second clickable search looks eight lines past the opening tag, so it can report a handler that belongs to a child button, and it misses longer tags. Open the file to see which element has the handler. If the project uses `eslint-plugin-jsx-a11y`, its rules `click-events-have-key-events` and `no-static-element-interactions` find these reliably.

- The template page order: centered hero with two buttons, logo row, three feature cards, testimonials, pricing, final call to action.
- A component library with its default colors, radius and font.
- Dark mode made by inverting light values, with borders and shadows that disappear.
- Badge, gradient text, glass bar and glow on one screen.
- Dashboard tiles or a bento grid for content that is not data and not a set of unequal parts.
- Everything fades up on scroll, and every card lifts on hover.
- Emoji as icons, or several icon libraries together.
- Invented proof: placeholder logos, round numbers without a source, quotes from nobody. Do not rewrite these. Report them and ask for real content or removal.
- Only the successful state is designed. Loading, empty, error and disabled are missing.

## Modernization

**React**

```bash
# Data fetched in effects: check whether the framework can load it
git grep -nE --untracked -A6 'useEffect\(' -- '*.tsx' '*.jsx' '*.ts'
```

- State copied from props or computed in an effect belongs in render.
- `useMemo` and `useCallback` around cheap values add noise. Remove them only where no memoized child or dependency list relies on them.

**Next.js**

```bash
git grep -nE --untracked '^["'\'']use client|ssr: *false|suppressHydrationWarning|<img ' -- '*.tsx' '*.jsx'
```

- `"use client"` on a page or layout that only needs one interactive child. Move the directive down to that child.
- From version 15, `params`, `searchParams`, `cookies()` and `headers()` are asynchronous. Version 16 removes synchronous access.
- In version 16, `middleware` is renamed `proxy`, and the image `priority` property is replaced by `preload`.
- A server action is a public endpoint. Check authorization and input inside it, not only on the page.

**Astro**

```bash
git grep -nE --untracked 'client:(load|only|idle|visible)|ViewTransitions|Astro\.glob|output: *["'\'']hybrid' -- '*.astro' '*.mdx' '*.mjs' '*.ts'
```

- A hydrated component with no interaction should be an `.astro` component. Use `client:load` only for what must work at once.
- `output: 'hybrid'` was removed in version 5, where `static` covers it. `ViewTransitions` became `ClientRouter` and was removed in version 6.
- Build the site and check that pages meant to be static ship no unexpected scripts.

**React Router (framework mode)**

```bash
git grep -nE --untracked 'react-router-dom|[^A-Za-z.](json|defer)\(|useNavigate\(' -- '*.tsx' '*.ts'
```

- Load data in `loader` and change it in `action`, not in effects and click handlers.
- In version 7, return plain objects instead of `json()` and `defer()`. To stream slow data, return the promise and render it with `<Await>`.
- Use a link, not `useNavigate`, for a navigation the user clicks. Check authorization in the loader or action.

## Quality checks

```bash
# Focus removed, and zoom blocked
git grep -nE --untracked 'outline: *(none|0)|outline-none|user-scalable=no|maximum-scale=1' -- '*.css' '*.scss' '*.tsx' '*.jsx' '*.astro' '*.vue' '*.svelte' '*.html'
# Unsanitized HTML
git grep -nE --untracked 'dangerouslySetInnerHTML|\.innerHTML *=|set:html|v-html|\{@html' -- '*.tsx' '*.jsx' '*.ts' '*.js' '*.astro' '*.vue' '*.svelte'
# Secrets in variables that reach the browser
git grep -nE --untracked '(NEXT_PUBLIC|VITE|PUBLIC)_[A-Z_]*(SECRET|PRIVATE|PASSWORD|SERVICE_ROLE)' -- .
# Tokens readable by any script on the page
git grep -nEi --untracked 'localStorage\.setItem\(.*(token|jwt|session)' -- '*.tsx' '*.jsx' '*.ts' '*.js'
```

- **Accessibility (WCAG 2.2 AA):** real buttons, links, labels and headings in order; a visible focus indicator; keyboard access to menus and dialogs, with focus returned on close; contrast 4.5:1 for text and 3:1 for large text and control edges; targets at least 24x24 CSS px, or smaller with enough space around them, and preferably 44x44 (links inside a sentence are exempt); useful `alt` text, empty for decoration; `prefers-reduced-motion` respected; ARIA only where HTML has no equivalent.
- **Performance:** largest contentful paint at most 2.5 s, interaction to next paint at most 200 ms, layout shift at most 0.1, each at the 75th percentile of real page loads, for mobile and desktop separately. Images have dimensions and suitable sizes; the main image is not lazy; fonts are few, with a fallback; heavy widgets load when needed; scripts from other sites are justified.
- **Security:** authorization and validation on the server for each request; parameterized queries; no open redirects; cookies with `HttpOnly`, `Secure` and `SameSite`; a content security policy; limits on login and costly endpoints.
- **Responsive:** no horizontal scroll at 320 px; check 768, 1024 and 1440 px, and 200% zoom.
- **Search and sharing (public pages):** unique title and description, canonical URL, sitemap, one main heading, real content in the initial HTML.
- **States:** forms keep input after an error and show the message beside the field; repeated submission is safe.

## Usually not a finding

- Long utility-class strings. Extract a component only if the markup repeats.
- `outline-none` with a visible `focus-visible` replacement.
- A default component library in an internal tool.
- One `useEffect` that connects to an external system.
