# Rustmin theme

The theme has two layers:

- **`resources/css/rustmin.css`**: plain CSS with no dependencies. Every class is prefixed `rm-`, and every colour, size and effect is a CSS custom property.
- **`resources/js/`**: React components and small modules that render that markup and add behaviour (charts, dropdowns, modals, tabs, toasts, liquid glass).

Vite bundles both (`npm run dev` / `npm run build`). Pages are Inertia page components in `resources/js/pages`.

## Files

```
resources/js/
  app.tsx                 Inertia entry: page resolver, default layouts, glass, flash toasts
  types.ts                shared prop types (SharedProps, Paginated, Tone) and Inertia typing
  layouts/
    AdminLayout.tsx       sidebar (menu config), header, footer; persists across visits
    AuthLayout.tsx        centered shell for sign-in and error pages
  components/
    Icon.tsx              <Icon name="users" />, <Brand />
    icons.ts              the icon set (24px stroke paths)
    ui.tsx                PageHead, Badge, IconTile, Progress, Alert, Field, InputGroup, ErrorSummary
    charts.tsx            LineChart, Sparkline, Donut
    Tabs.tsx              segmented tabs with the sliding pill (buttons or Inertia links)
    Dropdown.tsx          menu that closes on outside click, Escape and navigation
    Modal.tsx             Modal, ConfirmDialog
    Toaster.tsx           renders toasts
  lib/
    auth.ts               useAuth(): the signed-in user and can("users.delete")
    prefs.ts              theme, glass mode and sidebar state (persisted)
    glass.ts              liquid glass refraction and pointer sheen
    toast.ts              toast("Saved"), toast("Failed", "red")
  pages/                  one component per Inertia page
```

## Theming

Everything is a CSS custom property on `:root`. Override them in a stylesheet imported after the theme in `app.tsx`:

```css
/* resources/css/app.css */
:root { --rm-pink: #ff6a3d; --rm-grad-brand: linear-gradient(135deg, #ff6a3d, #ffb03d); }
```

```ts
// resources/js/app.tsx
import '../css/rustmin.css';
import '../css/app.css';
```

Dark is the default. `data-theme="light"` on `<html>` switches to light mode, and `data-sidebar="collapsed"` gives the icon-only sidebar. `lib/prefs.ts` sets and persists both (`setTheme`, `toggleTheme`, `toggleSidebar`; React hooks `useTheme`, `useGlass`, `useSidebarCollapsed`). The inline script in `resources/views/app.html` applies the saved values before first paint, so pages don't flash.

Tones work on any component that has a colour: `rm-tone-{pink|violet|indigo|orange|green|red|yellow|mix|gray}`. In TypeScript they are the `Tone` type.

## Liquid glass

Every surface is glass. Cards, menus, dialogs, toasts, the auth card, buttons, tabs, fields, the sidebar and the header share one material:

- **Tint and frost:** a translucent gradient tint with `backdrop-filter` blur, saturation and brightness (`--rm-lg-tint-1/2`, `--rm-lg-filter`, `--rm-lg-filter-lite` for controls).
- **Specular rim:** a 1px gradient ring in `::before`, bright top-left and bottom-right (`--rm-lg-rim-hi/lo`), plus inner highlights (`--rm-lg-inset`).
- **Sheen:** a highlight in `::after` that follows the pointer (`--rm-lg-sheen`; `lib/glass.ts` sets `--mx`/`--my`).
- **Refraction (Chromium only):** `lib/glass.ts` builds an SVG displacement filter for each panel, shaped to its size and corner radius, and prepends it to the panel's backdrop-filter, so the page bends at the edges. Strength: `--rm-lg-refraction` (px). It is rebuilt when a panel resizes.
- **Liquid motion:** elastic press and hover on buttons, a sliding pill in `<Tabs>`, and a stretching switch thumb (`--rm-ease-liquid`).
- **Aurora:** slow colour washes behind the app give the glass something to refract (`--rm-aurora-1..4`). Remove them with `data-rm-backdrop="plain"` on `<html>`.

Panels are found by class (`.rm-card`, `.rm-glass`, `.rm-modal__dialog`, `.rm-dropdown__menu`, `.rm-toast`, `.rm-auth__card`) through a `MutationObserver`, so any element React renders with one of those classes becomes glass with no extra code. Call `refreshGlass(el)` after changing a panel's corner radius.

Modes, set with `setGlass()` (persisted; Settings › General › Glass effect): `liquid` (default), `frost` (blur, no refraction), `off` (solid surfaces). `prefers-reduced-transparency: reduce` always gets solid surfaces.

Two layout rules make nested glass work. An element with `backdrop-filter` hides the page from its descendants' backdrop, so the header and the modal overlay keep their blur on a `::before` layer. Panels use `::before` and `::after` for the rim and sheen; don't put other pseudo-elements on them.

## Layout

```
.rm-app
├── aside.rm-sidebar      brand + collapse button, .rm-nav-section / .rm-nav-item, .rm-sidebar__foot
├── .rm-backdrop          closes the drawer on small screens
└── .rm-shell
    ├── header.rm-header  menu toggle (mobile), .rm-search, theme toggle, notifications, user menu
    ├── main.rm-main      .rm-page-head + page content
    └── footer.rm-footer
```

Below 1100px the sidebar becomes an off-canvas drawer; below 760px grids stack and the header search hides.

## Components

| Component | Use |
|---|---|
| `<PageHead title lead crumbs>` | page title, breadcrumbs (after "Dashboard") and right-aligned actions as children |
| `<Icon name size label>` | any key of `icons.ts`; decorative unless `label` is set |
| `<Badge tone soft dot>` | status and role badges |
| `<IconTile icon tone size>` | coloured icon square |
| `<Progress pct tone small>` | progress bar |
| `<Alert tone title dismissible>` | callout (`red`, `green`, `orange`, `violet`, or brand) |
| `<Field id label error help>` | label + control + help + validation error |
| `<InputGroup icon>` | input with a leading icon |
| `<ErrorSummary errors>` | "Please fix N fields" above a form |
| `<Tabs items active onChange>` | segmented tabs; items with `href` render Inertia links |
| `<Dropdown trigger>` | `trigger={({ open, toggle }) => <button onClick={toggle} />}` |
| `<Modal open onClose title actions>` | dialog (Escape and backdrop close it) |
| `<ConfirmDialog open onConfirm title message confirmLabel>` | destructive confirmation |
| `<LineChart config range>` | line/area chart: `{ prefix?, suffix?, label?, ranges: { key: { labels, series } } }` or a single `{ labels, series }`; series are `{ name, values, color?, dashed? }` |
| `<Sparkline values tone>` | trend line for stat cards |
| `<Donut config>` | `{ center?, caption?, label?, items: [{ label, value, color }] }` |
| `toast(message, tone)` | toast from anywhere; handlers flash one with `toast()` / `toast_error()` in Rust |

The CSS classes behind them, for hand-written markup:

| Group      | Classes |
|------------|---------|
| Shell      | `rm-app`, `rm-sidebar`, `rm-nav-section`, `rm-nav-item` (`is-active`, `__label`, `__badge`), `rm-shell`, `rm-header`, `rm-main`, `rm-footer`, `rm-page-head`, `rm-breadcrumb` |
| Buttons    | `rm-btn` + `--primary --light --ghost --danger --sm --lg --block`, `rm-icon-btn` (`--sm --plain`, `__badge`) |
| Surfaces   | `rm-card` (`--flush --chart`), `rm-glass`, `rm-card__head/__title/__sub`, `rm-grid--2/3/4/main/aside`, `rm-empty` |
| Metrics    | `rm-stat-card` (`__top __label __body __value __foot`), `rm-icon-tile`, `rm-delta` (`--down`), `rm-meter`, `rm-progress` |
| Charts     | `rm-chart`, `rm-donut` + `rm-legend`, `rm-spark`, `rm-legend-inline` + `rm-swatch` (`--line --dashed`) |
| People     | `rm-avatar` (`--sm --lg --xl`), `rm-avatar-stack`, `rm-user-btn` |
| Status     | `rm-badge` (`--soft --dot --lg`), `rm-dot`, `rm-alert`, `rm-toast` |
| Lists      | `rm-list`, `rm-feed` (timeline) |
| Tables     | `rm-toolbar`, `rm-bulkbar` (`is-visible`), `rm-table-wrap`, `rm-table`, `rm-cell-user`, `rm-num`, `rm-table-foot`, `rm-pagination`, `rm-matrix` |
| Forms      | `rm-form`, `rm-field`, `rm-label`, `rm-input`, `rm-select` (`--sm`), `rm-textarea`, `rm-input-group`, `rm-search`, `rm-kbd`, `rm-check`, `rm-switch`, `rm-help`, `rm-error`, `is-invalid`, `rm-settings-row` |
| Overlays   | `rm-dropdown` (`is-open`; `__menu __item __head __sep`), `rm-modal` (`is-open`; `__dialog`), `rm-tabs`/`rm-tab`/`rm-tabs__pill` |
| Auth       | `rm-auth`, `rm-auth__card`, `rm-divider` |

The UI components page (`/admin/components`, `pages/Components.tsx`) shows each one live.

`prefers-reduced-motion` turns animation off.

## Light mode glass

Glass only looks like glass when there is colour behind it and the panel is clear enough to show it. Light mode (section 17c of `rustmin.css`) therefore uses:

- a pastel wash under the whole page (plain gradients, no shapes) plus a stronger aurora;
- clear panels (`--rm-lg-tint-1/2` at 52% / 14% white) with `saturate(220%)` so the wash tints through;
- a bright 1.25px specular rim, a hairline dark edge (`--rm-lg-edge`) for definition on light backgrounds, and an inner shade along the bottom edge for thickness;
- glass pills for buttons, tabs and pagination, and recessed fields.

Tune it with the `--rm-lg-*` and `--rm-aurora-*` variables in the `[data-theme="light"]` block of 17c.
