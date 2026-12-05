# Rustmin theme

A standalone admin theme with no build step and no dependencies. It is two files:

```html
<link rel="stylesheet" href="https://fonts.bunny.net/css?family=urbanist:300,400,500,600,700">
<link rel="stylesheet" href="/assets/rustmin/css/rustmin.css?v=0.5.4">
<script src="/assets/rustmin/js/rustmin.js?v=0.5.4" defer></script>
```

It works with any backend (this Laravel-for-Rust app, plain HTML, Blade, Tera...). Every class is
prefixed `rm-`, and every behaviour is opt-in through `data-rm-*` attributes. The markup in
`resources/views/partials` (icons, sidebar, header) is plain HTML you can copy. Bump the `?v=` query
when you change the theme files so browsers fetch the new version.

## Theming

Everything is a CSS custom property on `:root`. Override them after the stylesheet:

```css
:root { --rm-pink: #ff6a3d; --rm-grad-brand: linear-gradient(135deg, #ff6a3d, #ffb03d); }
```

Dark is the default. Set `data-theme="light"` on `<html>` for light mode, and `data-sidebar="collapsed"`
for the icon-only sidebar. `rustmin.js` persists both in `localStorage` (`rm-theme`, `rm-sidebar`). Add the inline snippet from `partials/head.html` to avoid a flash
on load.

Tones work on any component that has a colour: `rm-tone-{pink|violet|indigo|orange|green|red|yellow|mix|gray}`.

## Liquid glass

Every surface is glass. Cards, menus, dialogs, toasts, the auth card, buttons, tabs, fields, the
sidebar and the header share one material:

- **Tint and frost:** a translucent gradient tint with `backdrop-filter` blur, saturation and
  brightness (`--rm-lg-tint-1/2`, `--rm-lg-filter`, `--rm-lg-filter-lite` for controls).
- **Specular rim:** a 1px gradient ring in `::before`, bright top-left and bottom-right
  (`--rm-lg-rim-hi/lo`), plus inner highlights (`--rm-lg-inset`).
- **Sheen:** a highlight in `::after` that follows the pointer (`--rm-lg-sheen`; rustmin.js sets `--mx`/`--my`).
- **Refraction (Chromium only):** rustmin.js builds an SVG displacement filter for each panel,
  shaped to its size and corner radius, and prepends it to the panel's backdrop-filter, so the page
  bends at the edges. Strength: `--rm-lg-refraction` (px). It is rebuilt when a panel resizes.
- **Liquid motion:** elastic press and hover on buttons, a sliding pill in `.rm-tabs`, and a
  stretching switch thumb (`--rm-ease-liquid`).
- **Aurora:** slow colour washes behind the app give the glass something to refract
  (`--rm-aurora-1..4`). Remove them with `data-rm-backdrop="plain"` on `<html>`.

Modes, set on `<html>` or with `Rustmin.setGlass()` (persisted; Settings → Glass effect):
`data-rm-glass="liquid"` (default), `"frost"` (blur, no refraction), `"off"` (solid surfaces).
`prefers-reduced-transparency: reduce` always gets solid surfaces.

Two layout rules make nested glass work. An element with `backdrop-filter` hides the page from
its descendants' backdrop, so the header and the modal overlay keep their blur on a `::before`
layer. Panels use `::before` and `::after` for the rim and sheen; don't put other pseudo-elements on them.
Call `Rustmin.refract(el)` after adding a glass panel dynamically.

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

| Group      | Classes |
|------------|---------|
| Shell      | `rm-app`, `rm-sidebar`, `rm-nav-section`, `rm-nav-item` (`is-active`, `__label`, `__badge`), `rm-shell`, `rm-header`, `rm-main`, `rm-footer`, `rm-page-head`, `rm-breadcrumb` |
| Buttons    | `rm-btn` + `--primary --light --ghost --danger --sm --lg --block`, `rm-icon-btn` (`--sm --plain`, `__badge`) |
| Surfaces   | `rm-card` (`--flush --chart`), `rm-glass`, `rm-card__head/__title/__sub`, `rm-grid--2/3/4/main/aside`, `rm-empty` |
| Metrics    | `rm-stat-card` (`__top __label __body __value __foot`), `rm-icon-tile`, `rm-delta` (`--down`), `rm-display`, `rm-meter`, `rm-progress` |
| Charts     | `rm-chart` (line/area), `rm-donut` + `rm-legend`, sparklines, `rm-legend-inline` + `rm-swatch` (`--line --dashed`) |
| People     | `rm-avatar` (`--sm --lg --xl`), `rm-avatar-stack`, `rm-user-btn` |
| Status     | `rm-badge` (`--soft --dot --lg`), `rm-dot`, `rm-alert`, toasts |
| Lists      | `rm-list`, `rm-feed` (timeline) |
| Tables     | `rm-toolbar`, `rm-bulkbar`, `rm-table-wrap`, `rm-table`, `rm-cell-user`, `rm-num`, `rm-table-foot`, `rm-pagination`, `rm-matrix` |
| Forms      | `rm-form`, `rm-field`, `rm-label`, `rm-input`, `rm-select` (`--sm`), `rm-textarea`, `rm-input-group`, `rm-search`, `rm-kbd`, `rm-check`, `rm-switch`, `rm-dropzone`, `rm-help`, `rm-error`, `is-invalid`, `rm-settings-row` |
| Overlays   | `rm-dropdown` (`__menu __item __head __sep`), `rm-modal` (`__dialog`), `rm-tabs`/`rm-tab`/`rm-tab-panel` |
| Auth       | `rm-auth`, `rm-auth__card`, `rm-divider` |

Tones apply to badges, avatars, icon tiles, progress bars and swatches:
`rm-tone-{pink|violet|indigo|orange|green|red|yellow|mix|gray}`.

## JavaScript hooks

| Attribute | Effect |
|-----------|--------|
| `data-rm-theme-toggle` | toggles dark/light |
| `data-rm-sidebar-collapse` | collapses the sidebar to icons (desktop) |
| `data-rm-sidebar-open` | opens the sidebar drawer (below 1100px); Esc or the backdrop closes it |
| `data-rm-search` | input focused by Ctrl/Cmd+K or `/` |
| `data-rm-chart` | line/area chart from a child `<script type="application/json">`: `{prefix?, suffix?, label?, range?, ranges: {key: {labels, series: [{name, values, color, dashed?}]}}}`, or a single `{labels, series}` |
| `data-rm-chart-range="key"` | button that switches the chart in the same card |
| `data-rm-spark="1,3,2,…"` | sparkline; colour comes from a tone class on the same element |
| `data-rm-donut` | donut from JSON `{center?, caption?, items: [{label, value, color}]}` |
| `data-rm-dropdown` + `data-rm-dropdown-trigger` | dropdown menu |
| `data-rm-modal-open="id"`, `data-rm-modal-close` | modal (Esc and backdrop close it) |
| `data-rm-toast="msg"` (+ `data-rm-toast-tone`) | toast on click; or call `Rustmin.toast(msg, tone)` |
| `data-rm-flash="msg"` | toast on page load (the admin layout renders it from `session("status")`) |
| `data-rm-modal-action` / `-text` on a `data-rm-modal-open` button | sets the modal form's `action` and fills `[data-rm-modal-text]` (per-row confirm dialogs) |
| `data-rm-perm-form` | role editor: `[data-rm-perm-group]` > `[data-rm-perm-all]` toggles its `[data-rm-perm]` boxes, `[data-rm-perm-count]` shows the total |
| `data-rm-tabs` with `.rm-tab[data-target="#panel"]` | tabs |
| `data-rm-dismiss` | closes its `.rm-alert` |
| `data-rm-theme-option` / `data-rm-glass-option` | radios bound to theme / glass mode |
| `data-rm-check-all` / `data-rm-check` | table select-all; shows `[data-rm-bulkbar]` in the same card with `[data-rm-bulk-count]` |

`prefers-reduced-motion` turns animation off.

## Light mode glass

Glass only looks like glass when there is colour behind it and the panel is clear enough to show
it. Light mode (section 17c of `rustmin.css`) therefore uses:

- a pastel wash under the whole page (plain gradients, no shapes) plus a stronger aurora;
- clear panels (`--rm-lg-tint-1/2` at 52% / 14% white) with `saturate(220%)` so the wash tints through;
- a bright 1.25px specular rim, a hairline dark edge (`--rm-lg-edge`) for definition on light
  backgrounds, and an inner shade along the bottom edge for thickness;
- glass pills for buttons, tabs and pagination, and recessed fields.

Tune it with the `--rm-lg-*` and `--rm-aurora-*` variables in the `[data-theme="light"]` block of 17c.
