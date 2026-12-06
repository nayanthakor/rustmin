use laravel::auth::{Authenticate, RedirectIfAuthenticated};
use laravel::prelude::*;

use crate::access;
use crate::http::handlers::{activity, auth, dashboard, pages, roles, settings, users};

/// Web routes. Files in `public/` (the theme assets) are served before these are matched.
///
/// Admin routes need a signed-in, active user (`Authenticate` + `access::active`). Routes inside
/// the `access::authorize` group also need the permission derived from their handler, for
/// example `users::index` -> `users.view`, `users::export` -> `users.export`. New routes there are
/// detected at startup and show up in the role editor; see `src/access/registry.rs`.
pub fn web(route: &mut Router) {
    route.middleware(RedirectIfAuthenticated).group(|route| {
        route.get("/login", auth::show);
        route.post("/login", auth::login);
    });

    route.redirect("/", "/admin");

    // Nested so `Authenticate` (guests -> /login) always runs before `access::active`.
    route.middleware(Authenticate).group(|route| route.middleware(access::active).group(|route| {
        // Any signed-in user.
        route.post("/logout", auth::logout);
        route.get("/admin/components", pages::components);

        // Permission-checked; each route's permission is detected from its handler.
        route.middleware(access::authorize).group(|route| {
            route.get("/admin", dashboard::index);

            route.get("/admin/users", users::index);
            route.get("/admin/users/create", users::create);
            route.get("/admin/users/export", users::export);
            route.post("/admin/users", users::store);
            route.post("/admin/users/bulk-destroy", users::bulk_destroy);
            route.get("/admin/users/{user}/edit", users::edit);
            route.put("/admin/users/{user}", users::update);
            route.delete("/admin/users/{user}", users::destroy);

            route.get("/admin/roles", roles::index);
            route.get("/admin/roles/create", roles::create);
            route.post("/admin/roles/review", roles::review);
            route.post("/admin/roles", roles::store);
            route.get("/admin/roles/{role}/edit", roles::edit);
            route.put("/admin/roles/{role}", roles::update);
            route.delete("/admin/roles/{role}", roles::destroy);

            route.get("/admin/activity", activity::index);
            route.get("/admin/settings", settings::index);
        });
    }));

    // Unmatched URLs render the Inertia `Error` page instead of the plain 404 view.
    route.fallback(async || laravel::abort(404));
}
