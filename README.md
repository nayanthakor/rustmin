<div align="center">

# Rustmin: Rust admin panel and dashboard starter kit

**Rustmin is a free, open-source admin panel boilerplate for Rust. It is built on [Laravel for Rust](https://docs.rs/laravel-rust) (Axum) with an Inertia + React + TypeScript frontend, and ships with authentication, user management, role-based access control (RBAC) with permissions detected from your routes, and a liquid glass dark/light theme.**

[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue)](LICENSE)
[![Rust 1.99+](https://img.shields.io/badge/rust-1.99%2B-orange?logo=rust)](https://www.rust-lang.org)
[![React 19](https://img.shields.io/badge/react-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![Inertia](https://img.shields.io/badge/inertia-3-9553e9)](https://inertiajs.com)
[![TypeScript](https://img.shields.io/badge/typescript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

Rust · Axum · Inertia · React · TypeScript · Vite · SQLite / PostgreSQL / MySQL

| Dark | Light |
|---|---|
| ![Rustmin dashboard, dark theme](docs/screenshots/dashboard-dark.jpg) | ![Rustmin dashboard, light theme](docs/screenshots/dashboard-light.jpg) |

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
- [FAQ](#faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Support Rustmin](#support-rustmin)

## Features

**Application**

- **Authentication:** session sign-in with "keep me signed in", sign-out, and a redirect back to the page you asked for. Only `active` accounts can sign in; an account that stops being active is signed out on its next request.
- **Users:** search, status tabs, role filter, pagination, bulk delete, CSV export of the current filter, and a create/edit form with server-side validation, inline errors and kept input.
- **Roles & permissions:** one role per user; a role is a set of permissions. Permissions are **detected from your routes**, so a new route shows up in the role editor with no registration. Newly detected permissions are flagged until an administrator reviews them; permissions whose route was removed are reported and cleaned up.
- **Escalation protection,** enforced on the server: you can only grant permissions you hold, only administrators can grant the administrator role, nobody can demote, deactivate or delete themselves, and at least one active administrator always remains.
- **Friendly error pages** (`403` explains the missing permission, `404`, `419`).
- Demo dashboard, activity log and settings pages to build on.

**Frontend**

- **Inertia + React + TypeScript:** Rust handlers keep the routing, validation and data; pages are React components with typed props. No JSON API to maintain.
- Single-page navigation with a persistent admin layout, link prefetching, a progress bar, and forms with inline validation errors that keep the user's input.
- Toasts flashed from Rust handlers (`toast("Saved")?`), and an Inertia error page for 403, 404 and 419.

**Theme**

- **Liquid glass** surfaces: blur, saturation, specular rim, pointer-following sheen and, in Chromium, real edge refraction. Three modes: `liquid`, `frost`, `off`.
- **Dark and light** modes, both tuned for glass, saved per browser, with no flash on load.
- Responsive: collapsible icon sidebar on desktop, off-canvas drawer below 1100px.
- Dependency-free React components (charts, tabs, dropdowns, modals, toasts) over one plain CSS file. Every class is `rm-` prefixed, so the stylesheet can also style hand-written markup.
- Respects `prefers-reduced-motion` and `prefers-reduced-transparency`.

## Screenshots

| | |
|---|---|
| ![Sign in](docs/screenshots/login.jpg) **Sign in.** Session login with "keep me signed in". | ![Users list](docs/screenshots/users.jpg) **Users.** Search, status tabs, role filter, bulk actions and CSV export. |
| ![User form with validation](docs/screenshots/user-form.jpg) **User form.** Server-side validation with inline errors. | ![Roles](docs/screenshots/roles.jpg) **Roles.** Members and permission coverage per role. |
| ![Role editor](docs/screenshots/role-editor.jpg) **Role editor.** Permissions detected from routes, grouped by module, with the routes each one guards. | ![Permission matrix](docs/screenshots/permission-matrix.jpg) **Permission matrix.** Every role at a glance. |
| ![UI components](docs/screenshots/components.jpg) **UI components.** A living style guide for every theme component. | |

## Quick start

**Requirements:** Rust 1.99 or newer (edition 2024) and Node.js 20 or newer. SQLite is bundled.

```sh
git clone https://github.com/nayanthakor/rustmin.git
cd rustmin
cp .env.example .env
npm install
npm run build                  # builds the frontend into public/build
cargo run -- key:generate      # writes APP_KEY to .env
cargo run -- migrate --seed    # creates storage/app/database.sqlite, 5 roles and 12 demo users
cargo run                      # http://127.0.0.1:8080
```

While developing the frontend, run `npm run dev` next to `cargo run` instead of `npm run build`. Vite writes `public/hot`, the app loads assets from the dev server, and React components update in place as you save. Stop Vite with Ctrl+C so it removes `public/hot`; if that file is left behind, delete it or the app keeps pointing at the stopped dev server.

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
npm run typecheck                   # TypeScript
```

Rust changes need a restart. On Windows, stop the server before running `cargo build` or another `cargo run`, because the running executable is locked.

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
  http/handlers/            one module per area; each renders an Inertia page
database/
  migrations/               one `migrate` function per file, picked up at compile time
  seeders/mod.rs            demo roles and users
  http/middleware.rs        HandleInertiaRequests: props shared with every page, the error page
resources/
  views/app.html            the Inertia root view (the only server template)
  css/rustmin.css           the theme stylesheet
  js/
    app.tsx                 Inertia entry: page resolver, default layouts, flash toasts
    types.ts                shared prop types
    layouts/                AdminLayout (sidebar menu config, header) and AuthLayout
    components/             Icon, charts, Tabs, Dropdown, Modal, form and layout pieces
    lib/                    auth (can), prefs (theme/glass/sidebar), glass, toast
    pages/                  one React component per page: Dashboard, Users/Index, Roles/Form, ...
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

```tsx
// In any page: the user and permissions are shared by HandleInertiaRequests
import { useAuth } from '@/lib/auth';

const { user, can } = useAuth();

{can('users.export') && <a className="rm-btn" href="/admin/users/export">Export CSV</a>}
<span>Signed in as {user.name} ({user.role})</span>
```

Hiding a button is only convenience: the route is still checked on the server. Sidebar items take a `perm` key and are hidden from users without it.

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
| App name in the browser tab | `.env` `APP_NAME`, and the `· Rustmin` title suffix in `resources/js/app.tsx` |
| Logo and wordmark | `Brand` in `resources/js/components/Icon.tsx` (inline SVG plus `.rm-brand__text`) |
| Footer text and version | `resources/js/layouts/AdminLayout.tsx` |
| Favicon | add `public/favicon.ico` (files in `public/` are served before routes) |
| Font | the font link in `resources/views/app.html` and `--rm-font` in the CSS |

### Colours and tokens

Every colour, radius, size and effect is a CSS custom property. Override them in your own stylesheet, imported after `rustmin.css`, rather than editing the theme file, so theme updates stay easy:

```css
/* resources/css/app.css */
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

```ts
// resources/js/app.tsx
import '../css/rustmin.css';
import '../css/app.css';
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

- Make light the default: change `data-theme="dark"` to `data-theme="light"` on `<html>` in `resources/views/app.html`.
- Switch from code: `setTheme('light')` from `resources/js/lib/prefs.ts`, or read it in a component with `useTheme()`.
- Light-mode overrides live in the `[data-theme="light"]` blocks of `rustmin.css`; section 17c covers light glass.

### Liquid glass

| Setting | How |
|---|---|
| Mode | `data-rm-glass="liquid"` (default), `"frost"` (blur, no refraction) or `"off"` (solid) on `<html>`; or **Settings › General › Glass effect**; or `setGlass('frost')` from `lib/prefs.ts` |
| Plain background | `data-rm-backdrop="plain"` on `<html>` removes the colour wash |
| Clarity | `--rm-lg-tint-1/2`: lower values give clearer glass |
| Blur and saturation | `--rm-lg-filter`, `--rm-lg-filter-lite` (controls) |
| Refraction strength | `--rm-lg-refraction` (pixels of edge bend, Chromium only) |
| Make anything glass | add the `rm-glass` class; it is picked up automatically, even when rendered later |

Users who set `prefers-reduced-transparency: reduce` always get solid surfaces.

### Navigation

The sidebar is configured in `navigation()` at the top of `resources/js/layouts/AdminLayout.tsx`:

```tsx
{
    title: 'Management',
    items: [
        { label: 'Users', href: '/admin/users', icon: 'users', perm: 'users.view' },
        { label: 'Reports', href: '/admin/reports', icon: 'chart', perm: 'reports.view' },
    ],
},
```

- The item whose `href` matches the current URL (or a sub-page of it) is highlighted.
- `icon` is any key of `resources/js/components/icons.ts`; add your own path there.
- `perm` hides the item from users without that permission. Leave it out to show the item to everyone.
- A section with no visible items is hidden.

### Adding a page

1. **Handler:** create `src/http/handlers/reports.rs` and add `pub mod reports;` to `handlers/mod.rs`.

   ```rust
   use laravel::inertia::{self, Page};
   use serde_json::json;

   pub async fn index() -> Page {
       inertia::render("Reports/Index", json!({ "rows": [] }))
   }
   ```

   The signed-in user, permissions and header data are added to every page by `HandleInertiaRequests`, so a handler sends only its own props.

2. **Page:** `resources/js/pages/Reports/Index.tsx`. It gets the admin layout automatically.

   ```tsx
   import { Head } from '@inertiajs/react';

   import { PageHead } from '@/components/ui';

   export default function Reports({ rows }: { rows: { id: number; name: string }[] }) {
       return (
           <>
               <Head title="Reports" />
               <PageHead title="Reports" lead="Exports and analytics." crumbs={[{ label: 'Reports' }]} />
               <div className="rm-card">{rows.length} rows</div>
           </>
       );
   }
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
       toast(format!("{} was added", product.name))?;
       Ok(Redirect::to("/admin/products"))
   }
   ```

   Validation failures redirect back automatically, and the page's `errors` prop fills in. `toast()` and `toast_error()` live in `src/http/handlers/mod.rs`.

4. **Routes:** in the `authorize` group, the handlers `products::index`, `create`, `store`, `edit`, `update` and `destroy` produce `products.view`, `products.create`, `products.update` and `products.delete`. Route model binding (`/admin/products/{product}` with a `product: Product` argument) loads the row, or returns 404.

5. **Form page:** Inertia's `useForm` submits JSON and shows the server's validation errors. CSRF is handled for you, because Inertia sends the `XSRF-TOKEN` cookie back.

   ```tsx
   const form = useForm({ name: product?.name ?? '', price_cents: product?.price_cents ?? 0 });

   <form onSubmit={(e) => { e.preventDefault(); product ? form.put(`/admin/products/${product.id}`) : form.post('/admin/products'); }}>
       <Field id="name" label="Name" error={form.errors.name}>
           <input className="rm-input" id="name" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
       </Field>
   </form>
   ```

   `pages/Users/Form.tsx` and `pages/Roles/Form.tsx` are complete examples, and `pages/Users/Index.tsx` shows filters in the URL, pagination, selection and delete dialogs.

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

The stylesheet is `resources/css/rustmin.css`, and the React components that render it are in `resources/js/components`. **[docs/theme.md](docs/theme.md)** documents every component, CSS class, token, the liquid glass engine and the light theme. The **UI components** page in the app (`/admin/components`) shows each one live.

## Deployment

```sh
npm ci && npm run build
cargo build --release
```

Copy the binary (`target/release/rustmin`) together with `public/` (including `public/build`), `resources/views/`, `storage/` and a production `.env`. Make sure there is no `public/hot` file on the server:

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

## FAQ

### What is Rustmin?

Rustmin is an open-source starter kit for building admin panels, back offices and internal dashboards in Rust. You clone it, rename it, and add your own pages; sign-in, users, roles, permissions, layout and theme are already done.

### Is there an admin dashboard template for Rust?

Yes. Rustmin gives a Rust web app a complete admin dashboard: a sidebar layout, stat cards, charts, tables, forms, modals and toasts, in dark and light mode. The backend is Rust (Laravel for Rust on Axum), and the pages are React components rendered through Inertia, so there is no separate JSON API to write.

### How do I add role-based access control (RBAC) to a Rust web app?

In Rustmin, put routes inside the `access::authorize` group in `src/routes/web.rs`. Every route in that group becomes a permission automatically named after its handler (for example a route handled by `reports::index` needs `reports.view`, and `reports::export` needs `reports.export`), shows up in the role editor, and is checked on every request. Administrators then grant permissions to roles in the UI. See [Access control (RBAC)](#access-control-rbac).

### Which databases does Rustmin support?

SQLite works out of the box, with no setup. PostgreSQL and MySQL are supported through laravel-rust's database features; see [Database](#database).

### Can I use Vue or Svelte instead of React?

Not out of the box. The pages and components are written in React. Inertia also supports Vue and Svelte, so the Rust side would stay the same, but the components in `resources/js` would need to be ported.

### How is Rustmin different from AdminLTE, Filament or react-admin?

| | Rustmin | AdminLTE | Filament | react-admin |
|---|---|---|---|---|
| Backend included | Rust (Axum) | No (HTML template) | PHP (Laravel) | No (needs your API) |
| Frontend | React + Inertia | Bootstrap + jQuery | Livewire | React |
| Auth and RBAC included | Yes, permissions from routes | No | Yes, via plugins | No |
| Language you write | Rust + TypeScript | Any | PHP | TypeScript |

Pick Rustmin if you want your admin panel's backend in Rust.

### Is Rustmin free for commercial use?

Yes. Rustmin is licensed under Apache 2.0, so you can use it in commercial and closed-source projects.

### Is Rustmin production ready?

The core (sessions, CSRF protection, server-side permission checks, escalation protection) is in place. Before going live, add the items still on the [roadmap](#roadmap) that your app needs, such as password reset, login rate limiting and two-factor authentication.

## Roadmap

- Audit trail of user and role changes, shown in the Activity log
- Password reset and email verification
- Login rate limiting and two-factor authentication
- Profile page and avatar uploads

Ideas and pull requests are welcome.

## Contributing

Pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the checks to run, [CHANGELOG.md](CHANGELOG.md) for what's changed, and [SECURITY.md](SECURITY.md) to report a vulnerability privately. Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md), and [ACCESSIBILITY.md](ACCESSIBILITY.md) describes our accessibility commitment and known limitations.

## License

Rustmin is open-source software licensed under the [Apache License 2.0](LICENSE).

Built on [Laravel for Rust](https://github.com/laravel/rust-framework). Rustmin is a community project and is not affiliated with or endorsed by Laravel.

## Support Rustmin

<div align="center">

**Rustmin is free, and it always will be. ❤️**

Every line of it was written in spare hours, out of love for Rust and for the people who build with it. If Rustmin saved you a week of setup, helped you ship something you're proud of, or simply made your day a little easier, a small donation would truly mean the world to me. It keeps this project alive, pays for the late nights, and tells me that this work matters to someone out there.

Whatever you can give, thank you from the bottom of my heart. 💖

<a href="https://razorpay.me/@nayankumarvitthalbhaithakor"><img src="https://img.shields.io/badge/Donate-Razorpay-ff4d8d?style=for-the-badge&logo=razorpay&logoColor=white" alt="Donate to Rustmin with Razorpay"></a>

*Not able to donate? A ⭐ on GitHub or a mention to a friend helps just as much.*

</div>
