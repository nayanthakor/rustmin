<div align="center">

# Rustmin

**An open-source admin panel boilerplate for [Laravel for Rust](https://docs.rs/laravel-rust), with a liquid glass theme, real authentication and route-aware role-based access control.**

Rust · Axum · MiniJinja · SQLite / PostgreSQL / MySQL · no frontend build step

![Rustmin dashboard, dark theme](docs/screenshots/dashboard-dark.jpg)

</div>

---

## Contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Access control (RBAC)](#access-control-rbac)
- [Customization](#customization)
  - [Branding](#branding) · [Colours and tokens](#colours-and-tokens) · [Dark and light mode](#dark-and-light-mode) · [Liquid glass](#liquid-glass) · [Navigation](#navigation) · [Adding a page](#adding-a-page) · [Adding a CRUD module](#adding-a-crud-module) · [Database](#database) · [Configuration](#configuration)
- [Theme reference](#theme-reference)
- [Deployment](#deployment)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Features

**Application**

- **Authentication:** session sign-in with "keep me signed in", sign-out, and a redirect back to the page you asked for. Only `active` accounts can sign in; an account that stops being active is signed out on its next request.
- **Users:** search, status tabs, role filter, pagination, bulk delete, CSV export of the current filter, and a create/edit form with server-side validation, inline errors and kept input.
- **Roles & permissions:** one role per user; a role is a set of permissions. Permissions are **detected from your routes**, so a new route shows up in the role editor with no registration. Newly detected permissions are flagged until an administrator reviews them; permissions whose route was removed are reported and cleaned up.
- **Escalation protection,** enforced on the server: you can only grant permissions you hold, only administrators can grant the administrator role, nobody can demote, deactivate or delete themselves, and at least one active administrator always remains.
- **Friendly error pages** (`403` explains the missing permission, `404`, `419`).
- Demo dashboard, activity log and settings pages to build on.

**Theme**

- **Liquid glass** surfaces: blur, saturation, specular rim, pointer-following sheen and, in Chromium, real edge refraction. Three modes: `liquid`, `frost`, `off`.
- **Dark and light** modes, both tuned for glass, saved per browser, with no flash on load.
- Responsive: collapsible icon sidebar on desktop, off-canvas drawer below 1100px.
- Dependency-free charts (line/area with ranges, sparklines, donut), tables, forms, tabs, dropdowns, modals and toasts.
- **Two static files** (`rustmin.css`, `rustmin.js`), no npm, no bundler. Every class is `rm-` prefixed and every behaviour is a `data-rm-*` attribute, so the theme works with any backend.
- Respects `prefers-reduced-motion` and `prefers-reduced-transparency`.

## Screenshots

| | |
|---|---|
| ![Dashboard, light theme](docs/screenshots/dashboard-light.jpg) **Dashboard, light theme.** Liquid glass over a soft colour wash. | ![Sign in](docs/screenshots/login.jpg) **Sign in.** Session login with "keep me signed in". |
| ![Users list](docs/screenshots/users.jpg) **Users.** Search, status tabs, role filter, bulk actions and CSV export. | ![User form with validation](docs/screenshots/user-form.jpg) **User form.** Server-side validation with inline errors. |
| ![Roles](docs/screenshots/roles.jpg) **Roles.** Members and permission coverage per role. | ![Role editor](docs/screenshots/role-editor.jpg) **Role editor.** Permissions detected from routes, grouped by module, with the routes each one guards. |
| ![Permission matrix](docs/screenshots/permission-matrix.jpg) **Permission matrix.** Every role at a glance. | ![UI components](docs/screenshots/components.jpg) **UI components.** A living style guide for every theme component. |

## Quick start

**Requirements:** Rust 1.99 or newer (edition 2024). Nothing else; SQLite is bundled.

```sh
git clone https://github.com/nayanthakor/rustmin.git
cd rustmin
cp .env.example .env
cargo run -- key:generate      # writes APP_KEY to .env
cargo run -- migrate --seed    # creates storage/app/database.sqlite, 5 roles and 12 demo users
cargo run                      # http://127.0.0.1:8080
```

Sign in with one of the demo accounts. Every demo password is `password`.

| Email | Role | Can |
|---|---|---|
| `ava@example.com` | Administrator | everything |
| `marcus@example.com`, `priya@example.com` | Manager | manage users; view roles, activity and settings |
| `theo@example.com`, `lena@example.com` | Editor | dashboard, view users |
| `jonas@example.com` | Support | dashboard, view and edit users |
| `kenji@example.com` | Analyst | dashboard, activity log |

> [!WARNING]
> The demo accounts are for local development. Change or remove them (Users › Edit, or `database/seeders/mod.rs`) before you deploy.

Useful commands:

```sh
cargo run -- migrate:fresh --seed   # drop everything, migrate and seed again
cargo run -- route:list             # every route with its handler and middleware
cargo run -- list                   # all console commands
cargo test                          # unit tests
```

Templates reload on save in debug builds; Rust changes need a restart. On Windows, stop the server before running `cargo build` or another `cargo run`, because the running executable is locked.

## Project structure

```
src/
  main.rs                   builds the app (migrations, seeders, auth, routes), then detects permissions
  routes/web.rs             all web routes: guest, signed-in and permission-checked groups
  access/
    mod.rs                  Grants (a user's permissions) and role permission sync
    registry.rs             permissions detected from routes: naming rules, MODULES, OVERRIDES
    detection.rs            new (unreviewed) and stale permissions
    middleware.rs           share (me + can for every view) and authorize (route permission check)
  models/                   User, Role, RolePermission, PermissionRecord
  http/handlers/            one module per area: users, roles, auth, dashboard, settings, ...
database/
  migrations/               one `migrate` function per file, picked up at compile time
  seeders/mod.rs            demo roles and users
resources/views/
  layouts/                  admin shell and auth shell
  partials/                 head, SVG icon sprite, brand, sidebar (menu config), header
  admin/, auth/, errors/    pages
public/assets/rustmin/      the theme: css/rustmin.css and js/rustmin.js
docs/
  theme.md                  full theme reference (components, tokens, JS hooks)
  screenshots/              images used in this README
```

## Access control (RBAC)

Each user has **one role**, and a role is a set of **permissions**. Roles and their grants live in the database and are managed at **Roles & permissions**. The permissions themselves come from your routes.

### Permissions are detected from routes

At startup Rustmin reads the route table. Every route inside the `access::authorize` group gets a permission named `{module}.{ability}`, taken from its handler's module and function name and following Laravel's resource conventions:

| Handler | Permission |
|---|---|
| `users::index`, `users::show` | `users.view` |
| `users::create`, `users::store` | `users.create` |
| `users::edit`, `users::update` | `users.update` |
| `users::destroy`, `users::bulk_destroy` | `users.delete` |
| anything else, e.g. `users::export` | `users.export` |

So protecting a new page just means registering its route in the right group:

```rust
// src/routes/web.rs
route.middleware(access::authorize).group(|route| {
    route.get("/admin/reports", reports::index);          // needs reports.view
    route.get("/admin/reports/export", reports::export);  // needs reports.export
});
```

On the next start:

- the new permissions appear in the role editor and the matrix, flagged **New**;
- the **Administrator** (system) role has them immediately;
- **every other role is denied** until an administrator grants them (secure by default).

When you remove a route, its permission stops granting anything at once. The roles page lists it as stale until someone clicks **Mark as reviewed**, which also revokes it from every role.

Routes in the signed-in group but outside `authorize` (sign-out, the UI components page) only need an active, signed-in user.

### Overrides and module labels

`src/access/registry.rs` has two small tables:

```rust
/// (module, label, description, icon), in display order. Unlisted modules follow, A to Z.
pub const MODULES: &[(&str, &str, &str, &str)] = &[
    ("users", "Users", "Accounts, profiles and access", "users"),
    // ("reports", "Reports", "Exports and analytics", "chart"),
];

/// ("module::action", "permission.key") for handlers that don't fit the convention.
pub const OVERRIDES: &[(&str, &str)] = &[
    ("roles::review", "roles.update"),
];
```

A module that isn't listed still works. It is labelled from its name and gets a key icon.

### Checking permissions in code and views

```rust
// In a handler
use crate::access::{self, Grants};

let grants = Grants::of(&user).await?;
if grants.has(access::USERS_DELETE) { /* ... */ }
```

```html
<!-- In any admin view: `me` and `can` are shared by access::share -->
{% if can["users.export"] %}
  <a class="rm-btn" href="/admin/users/export">Export CSV</a>
{% endif %}
<span>Signed in as {{ me.name }} ({{ me.role }})</span>
```

Sidebar items take a `"perm"` key and are hidden from users without it.

### Built-in safety rules

These are enforced on the server, not only hidden in the UI:

- Only members of the system role can grant it, or edit or delete its members.
- A role can only be given permissions the editor holds; only the system role edits its own role.
- Nobody can change their own role, deactivate themselves, or delete themselves.
- At least one active administrator always remains; a role with members can't be deleted.

## Customization

### Branding

| What | Where |
|---|---|
| App name in the browser tab | `.env` `APP_NAME`, and the `· Rustmin` suffix in `resources/views/partials/head.html` |
| Logo and wordmark | `resources/views/partials/brand.html` (inline SVG plus `.rm-brand__text`) |
| Footer text and version | `resources/views/layouts/admin.html` |
| Favicon | add `public/favicon.ico` (files in `public/` are served before routes) |
| Font | the font link in `partials/head.html` and `--rm-font` in the CSS |

### Colours and tokens

Every colour, radius, size and effect is a CSS custom property. Override them in your own stylesheet, loaded after `rustmin.css`, rather than editing the theme file, so theme updates stay easy:

```css
/* public/assets/app.css */
:root {
  --rm-pink: #ff6a3d;                                         /* brand accent */
  --rm-pink-2: #ff9a5c;
  --rm-grad-brand: linear-gradient(135deg, #ff6a3d, #ffb03d); /* primary buttons, active items */
  --rm-glow: 0 10px 36px -12px rgba(255, 106, 61, .7);
  --rm-font: "Inter", system-ui, sans-serif;
  --rm-r-lg: 16px;                                            /* card radius */
  --rm-sidebar-w: 248px;
}
[data-theme="light"] {
  --rm-pink: #e5531f;   /* deeper accent for contrast on light glass */
}
```

```html
<!-- partials/head.html, after rustmin.css -->
<link rel="stylesheet" href="/assets/app.css">
```

| Token group | Variables |
|---|---|
| Surfaces | `--rm-bg`, `--rm-bg-2`, `--rm-solid`, `--rm-surface(-2,-3)`, `--rm-border(-strong)` |
| Text | `--rm-text`, `--rm-text-2`, `--rm-muted`, `--rm-dim` |
| Brand and status | `--rm-pink`, `--rm-magenta`, `--rm-violet`, `--rm-indigo`, `--rm-orange`, `--rm-green`, `--rm-red`, `--rm-yellow`, `--rm-grad-brand`, `--rm-grad-mix` |
| Shape and layout | `--rm-r-sm`, `--rm-r`, `--rm-r-lg`, `--rm-r-xl`, `--rm-pill`, `--rm-sidebar-w(-collapsed)`, `--rm-header-h`, `--rm-gutter` |
| Glass | `--rm-lg-tint-1/2`, `--rm-lg-filter(-lite)`, `--rm-lg-rim-hi/lo`, `--rm-lg-edge`, `--rm-lg-inset`, `--rm-lg-drop`, `--rm-lg-sheen`, `--rm-lg-refraction` |
| Background | `--rm-aurora-1..4`, `--rm-grid-line` |

Coloured components take a tone class: `rm-tone-{pink|violet|indigo|orange|green|red|yellow|mix|gray}`. Roles pick their colour from the same list in the role editor.

### Dark and light mode

Dark is the default. The header button toggles the mode and **Settings › General › Theme** sets it; the choice is saved in `localStorage` and applied before first paint.

- Make light the default: change `data-theme="dark"` to `data-theme="light"` on `<html>` in `layouts/admin.html` and `layouts/auth.html`.
- Switch from script: `Rustmin.setTheme("light")`.
- Light-mode overrides live in the `[data-theme="light"]` blocks of `rustmin.css`; section 17c covers light glass.

### Liquid glass

| Setting | How |
|---|---|
| Mode | `data-rm-glass="liquid"` (default), `"frost"` (blur, no refraction) or `"off"` (solid) on `<html>`; or **Settings › General › Glass effect**; or `Rustmin.setGlass("frost")` |
| Plain background | `data-rm-backdrop="plain"` on `<html>` removes the colour wash |
| Clarity | `--rm-lg-tint-1/2`: lower values give clearer glass |
| Blur and saturation | `--rm-lg-filter`, `--rm-lg-filter-lite` (controls) |
| Refraction strength | `--rm-lg-refraction` (pixels of edge bend, Chromium only) |
| Make anything glass | add the `rm-glass` class; call `Rustmin.refract(el)` if you insert it after page load |

Users who set `prefers-reduced-transparency: reduce` always get solid surfaces.

### Navigation

The sidebar is configured at the top of `resources/views/partials/sidebar.html`:

```jinja
{"title": "Management", "items": [
  {"key": "users",   "label": "Users",   "href": "/admin/users",   "icon": "users", "perm": "users.view"},
  {"key": "reports", "label": "Reports", "href": "/admin/reports", "icon": "chart", "perm": "reports.view"},
]},
```

- `key` matches the `active` value your handler passes, to highlight the item.
- `icon` is any `#i-*` symbol in `partials/icons.html`; add your own `<symbol>` there.
- `perm` hides the item from users without that permission. Leave it out to show the item to everyone.
- A section with no visible items is hidden.

### Adding a page

1. **Handler:** create `src/http/handlers/reports.rs` and add `pub mod reports;` to `handlers/mod.rs`.

   ```rust
   use laravel::view::{View, view};
   use serde_json::json;

   use super::{shell, with};

   pub async fn index() -> laravel::Result<View> {
       let data = json!({ "rows": [] });
       Ok(view("admin.reports", with(shell("reports", "Reports").await?, data)))
   }
   ```

   `shell(active, title)` adds what the layout needs: page title, active nav item and notifications.

2. **View:** `resources/views/admin/reports.html`

   ```jinja
   {% extends "layouts.admin" %}
   {% block content %}
   <div class="rm-page-head">
     <div><h1>Reports</h1><p>Exports and analytics.</p></div>
   </div>
   <div class="rm-card">...</div>
   {% endblock %}
   ```

3. **Route:** add it to the `access::authorize` group in `src/routes/web.rs` (permission `reports.view`), and add a sidebar item.
4. Restart, then grant `reports.view` to the roles that need it at **Roles & permissions**.

### Adding a CRUD module

**Users** (`src/http/handlers/users.rs`, `resources/views/admin/users/`) is the reference implementation. To add your own:

1. **Migration:** a new file in `database/migrations/`, named with a timestamp.

   ```rust
   // database/migrations/2027_01_10_090000_create_products_table.rs
   use laravel::db::AnyTransaction;

   pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
       tx.schema()
           .create("products", |table| {
               table.id();
               table.string("name");
               table.integer("price_cents").default(0);
               table.timestamps();
           })
           .await
   }
   ```

   Migrations are forward-only. To change a table later, add a new migration rather than editing a shipped one.

2. **Model:** `src/models/product.rs`, exported from `src/models/mod.rs`.

   ```rust
   use laravel::model::model;
   use laravel::time::Timestamp;

   #[model]
   pub struct Product {
       pub id: i64,
       pub name: String,
       #[default]
       pub price_cents: i64,
       pub created_at: Timestamp,
       pub updated_at: Timestamp,
   }
   ```

3. **Validated input and handlers:**

   ```rust
   #[laravel::input(fills = Product)]
   #[validate(anyone)]
   pub struct ProductForm {
       #[validate(required, max_length(120))]
       name: String,
       #[validate(min_value(0))]
       price_cents: i64,
   }

   pub async fn store(Valid(form): Valid<ProductForm>) -> laravel::Result<Redirect> {
       let product = create!(Product { ..form }).await?;
       Ok(Redirect::to("/admin/products").with("status", format!("{} was added", product.name)))
   }
   ```

   Validation failures redirect back automatically. Views read errors with `error("name")` and kept input with `old("name", default)`, and the `status` flash appears as a toast.

4. **Routes:** in the `authorize` group, the handlers `products::index`, `create`, `store`, `edit`, `update` and `destroy` produce `products.view`, `products.create`, `products.update` and `products.delete`. Route model binding (`/admin/products/{product}` with a `product: Product` argument) loads the row, or returns 404.

5. **Forms:** include `{{ csrf_field() }}`, and spoof PUT or DELETE with `<input type="hidden" name="_method" value="PUT">`.

### Database

SQLite is the default and needs no setup. To use PostgreSQL or MySQL/MariaDB:

```toml
# Cargo.toml
laravel-rust = { version = "0.2.0", features = ["database-postgres"] }   # or "database-mysql"
```

```ini
# .env
DB_CONNECTION=pgsql
DATABASE_URL=postgres://user:password@localhost:5432/rustmin
```

Then run `cargo run -- migrate --seed`. The migrations use the schema builder, not raw SQL. Sessions are stored in the database (`SESSION_DRIVER=database`); the `file`, `cookie` and `redis` drivers are also available.

### Configuration

| `.env` key | Default | Purpose |
|---|---|---|
| `APP_NAME` | `Rustmin` | application name |
| `APP_ENV` | `local` | `production` makes destructive commands ask for confirmation |
| `APP_KEY` | (generated) | encryption key; create it with `cargo run -- key:generate` |
| `APP_DEBUG` | `true` | detailed error pages; **set `false` in production** |
| `SERVER_HOST` / `SERVER_PORT` | `127.0.0.1` / `8080` | listen address |
| `DB_CONNECTION` / `DATABASE_URL` | SQLite file | database |
| `SESSION_DRIVER` / `SESSION_LIFETIME` | `database` / `120` | sessions (lifetime in minutes) |

## Theme reference

The theme is two standalone files and can be used on its own with any backend:

```html
<link rel="stylesheet" href="/assets/rustmin/css/rustmin.css">
<script src="/assets/rustmin/js/rustmin.js" defer></script>
```

**[docs/theme.md](docs/theme.md)** documents every component class, layout rule, token and `data-rm-*` JavaScript hook. The **UI components** page in the app (`/admin/components`) shows each one live.

When you change the theme files, bump the `?v=` query in `partials/head.html` and the layouts so browsers fetch the new version.

## Deployment

```sh
cargo build --release
```

Copy the binary (`target/release/rustmin`) together with `public/`, `resources/`, `storage/` and a production `.env`:

```ini
APP_ENV=production
APP_DEBUG=false
APP_KEY=...            # generate once and keep it secret
SERVER_HOST=0.0.0.0
DATABASE_URL=...
```

Then run the migrations and start the server:

```sh
./rustmin migrate --force
./rustmin
```

Put it behind a reverse proxy that terminates TLS (nginx, Caddy or a load balancer). Change the demo accounts, or don't seed them, before going live.

## Roadmap

- Audit trail of user and role changes, shown in the Activity log
- Password reset and email verification
- Login rate limiting and two-factor authentication
- Profile page and avatar uploads

Ideas and pull requests are welcome.

## Contributing

1. Fork the repository and create a branch.
2. Run `cargo clippy --all-targets` and `cargo test` before you open a pull request.
3. Keep `rustmin.css` and `rustmin.js` dependency-free, and document new classes or hooks in `docs/theme.md`.
4. For UI changes, include screenshots in both dark and light modes.

## License

Rustmin is open-source software licensed under the [Apache License 2.0](LICENSE).

Built on [Laravel for Rust](https://github.com/laravel/rust-framework). Rustmin is a community project and is not affiliated with or endorsed by Laravel.
