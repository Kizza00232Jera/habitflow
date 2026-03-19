# Step 1 — Project Setup & Design Foundation

## What We Built
- Vite + React 19 project with Tailwind CSS v4
- Custom design system (colors, fonts, spacing)
- Bottom tab bar navigation (Today / Month / Week / Stats)
- PWA configuration via vite-plugin-pwa
- `navigator.storage.persist()` hook for data persistence
- Phone-locked container (max-width 430px, centered on desktop)

## Why Vite Over CRA or Next.js

**CRA (Create React App)** is deprecated. Don't use it for new projects.

**Next.js** is built for server-rendered apps with API routes, SSR, and deployment to Vercel. HabitFlow has no backend, no SEO needs, and needs to work fully offline as a PWA. Next.js would add server-side complexity we don't need.

**Vite** is a pure frontend build tool — fast HMR, tiny bundles, and perfect for SPAs and PWAs. It starts the dev server in ~200ms vs 5+ seconds with Webpack-based tools.

## Tailwind CSS v4 vs v3

Tailwind v4 was installed because Vite scaffolded with the latest version. Key difference: v4 uses **CSS-based configuration** via `@theme` blocks instead of `tailwind.config.js`. This means our design tokens live directly in CSS:

```css
@theme {
  --color-accent: #F97316;
  --font-display: 'Syne', sans-serif;
}
```

These become usable as Tailwind classes: `text-accent`, `font-display`, etc.

## Why IndexedDB + persist() Over localStorage

- **localStorage** is limited to ~5-10MB, stores only strings, and browsers can evict it at any time
- **IndexedDB** (via Dexie.js) supports 100MB+, stores structured data, and allows indexed queries
- **`navigator.storage.persist()`** asks the browser to mark our data as "important" — once granted, the browser won't evict it even under storage pressure. On mobile PWAs, this is almost always granted

We call `persist()` once on app mount. The hook returns the result so we could show UI about it if needed.

## Tab Navigation Without a Router

For a 4-tab mobile app with no deep linking needs, a React Router is overkill. We use a simple `useState('today')` pattern:

```jsx
const [activeTab, setActiveTab] = useState('today')
const Page = PAGES[activeTab]  // maps tab id to component
```

The nav bar is `position: fixed` at the bottom, constrained to `max-width: 430px` to match the phone container. Active tab gets `text-accent` (orange), inactive gets `text-text-tertiary`.

## Phone-Locked Container

On desktop, the app is locked to phone width:

```css
#root {
  max-width: 430px;
  margin: 0 auto;
  background: var(--color-bg-primary);
}

html {
  background: var(--color-backdrop); /* #0A0A0A — darker than the app */
}
```

This creates a phone-shaped island on desktop. On actual phones (<430px), it fills the screen naturally.

## PWA Config (vite-plugin-pwa)

The PWA manifest is configured in `vite.config.js` with Workbox for caching. Key settings:
- `registerType: 'autoUpdate'` — new service worker installs silently
- `display: 'standalone'` — hides browser UI when installed
- `orientation: 'portrait'` — locks to portrait on mobile
- Google Fonts are cached with `CacheFirst` strategy (load once, serve from cache forever)

Icons (icon-192.png, icon-512.png) are referenced but not created yet — that's Step 7.

## Gotchas
- Tailwind v4 `@theme` colors must use `--color-*` prefix to become utility classes. `--color-accent: #F97316` becomes `text-accent`, `bg-accent`, etc.
- The `font-body` / `font-display` / `font-mono` classes come from `--font-*` theme variables
- `min-h-dvh` uses dynamic viewport height (accounts for mobile browser chrome), not `min-h-screen`
- The nav bar uses `left-1/2 -translate-x-1/2` to center it within the viewport while respecting `max-w-[430px]`
