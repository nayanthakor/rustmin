//! The permission catalog, detected from the application's routes at startup.
//!
//! Every route behind [`authorize`](super::authorize) gets a permission named after its handler,
//! `{module}.{ability}`, where `module` is the handler's module and `ability` follows Laravel's
//! resource conventions:
//!
//! | handler action                     | ability  | e.g. `users::...`  |
//! |------------------------------------|----------|--------------------|
//! | `index`, `show`                    | `view`   | `users.view`       |
//! | `create`, `store`                  | `create` | `users.create`     |
//! | `edit`, `update`                   | `update` | `users.update`     |
//! | `destroy`, `delete`, `bulk_destroy`| `delete` | `users.delete`     |
//! | anything else                      | its name | `users.export`     |
//!
//! So a new route needs no registration: add it inside the `authorize` group and its permission
//! appears in the role editor (granted to the system role, denied to every other role until an
//! administrator ticks it). [`OVERRIDES`] maps a handler to a different key when the convention
//! doesn't fit; [`MODULES`] gives modules a label, description, icon and order.

use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

use laravel::routing::RouteTable;
use serde::Serialize;

/// `(module, label, description, icon)`, in display order. Unlisted modules follow, A to Z.
pub const MODULES: &[(&str, &str, &str, &str)] = &[
    ("dashboard", "Dashboard", "Overview metrics and charts", "dashboard"),
    ("users", "Users", "Accounts, profiles and access", "users"),
    ("roles", "Roles & permissions", "Who can do what", "shield"),
    ("activity", "Activity log", "Audit trail of changes", "activity"),
    ("settings", "Settings", "Workspace configuration", "settings"),
];

/// `("module::action", "permission.key")` for handlers that don't follow the convention.
pub const OVERRIDES: &[(&str, &str)] = &[
    // Reviewing detected permissions is part of editing roles.
    ("roles::review", "roles.update"),
];

#[derive(Clone, Debug, Serialize)]
pub struct Permission {
    pub key: String,
    pub label: String,
    /// The routes it guards, such as `GET /admin/users`.
    pub routes: Vec<String>,
}

#[derive(Clone, Debug, Serialize)]
pub struct Group {
    pub key: String,
    pub label: String,
    pub description: String,
    pub icon: String,
    pub permissions: Vec<Permission>,
}

#[derive(Debug, Default)]
struct Registry {
    groups: Vec<Group>,
    keys: BTreeSet<String>,
}

static REGISTRY: OnceLock<Registry> = OnceLock::new();

/// Build the catalog from the guarded routes. Call once, after the application is created.
pub fn init(routes: &RouteTable) {
    let mut found: BTreeMap<String, BTreeMap<String, Vec<String>>> = BTreeMap::new();
    for route in routes.iter() {
        if !route.middleware.iter().any(|m| m == super::middleware::AUTHORIZE) {
            continue;
        }
        let Some(key) = permission_for(&route.handler) else { continue };
        let (module, ability) = key.split_once('.').unwrap_or((&key, "access"));
        let methods: Vec<&str> = route.methods.iter().map(String::as_str).filter(|m| *m != "HEAD").collect();
        found
            .entry(module.to_owned())
            .or_default()
            .entry(ability.to_owned())
            .or_default()
            .push(format!("{} {}", methods.join("|"), route.uri));
    }

    let rank = |module: &str| MODULES.iter().position(|m| m.0 == module).unwrap_or(usize::MAX);
    let mut modules: Vec<_> = found.into_iter().collect();
    modules.sort_by(|a, b| rank(&a.0).cmp(&rank(&b.0)).then_with(|| a.0.cmp(&b.0)));

    let mut registry = Registry::default();
    for (module, abilities) in modules {
        let meta = MODULES.iter().find(|m| m.0 == module);
        let mut permissions: Vec<Permission> = abilities
            .into_iter()
            .map(|(ability, routes)| Permission { key: format!("{module}.{ability}"), label: ability_label(&ability), routes })
            .collect();
        permissions.sort_by_key(|p| (ability_rank(p.key.split_once('.').map_or("", |s| s.1)), p.key.clone()));
        registry.keys.extend(permissions.iter().map(|p| p.key.clone()));
        registry.groups.push(Group {
            label: meta.map_or_else(|| title(&module), |m| m.1.to_owned()),
            description: meta.map_or_else(|| "Detected from routes".to_owned(), |m| m.2.to_owned()),
            icon: meta.map_or("key", |m| m.3).to_owned(),
            key: module,
            permissions,
        });
    }
    let _ = REGISTRY.set(registry);
}

fn registry() -> &'static Registry {
    REGISTRY.get_or_init(Registry::default)
}

/// The detected permissions, grouped by module.
pub fn catalog() -> &'static [Group] {
    &registry().groups
}

pub fn all() -> impl Iterator<Item = &'static str> {
    registry().keys.iter().map(String::as_str)
}

pub fn is_known(key: &str) -> bool {
    registry().keys.contains(key)
}

/// The permission a handler path (`crate::http::handlers::users::index`) needs.
pub fn permission_for(handler: &str) -> Option<String> {
    let mut parts = handler.rsplit("::");
    let action = parts.next()?;
    let module = parts.next()?;
    if action.contains(' ') || module.is_empty() {
        return None; // a redirect or view route, not a handler
    }
    let short = format!("{module}::{action}");
    if let Some((_, key)) = OVERRIDES.iter().find(|(h, _)| *h == short) {
        return Some((*key).to_owned());
    }
    let ability = match action {
        "index" | "show" => "view",
        "create" | "store" => "create",
        "edit" | "update" => "update",
        "destroy" | "delete" | "bulk_destroy" => "delete",
        other => other,
    };
    Some(format!("{module}.{ability}"))
}

fn ability_rank(ability: &str) -> usize {
    ["view", "create", "update", "delete"].iter().position(|a| *a == ability).unwrap_or(4)
}

fn ability_label(ability: &str) -> String {
    match ability {
        "update" => "Edit".to_owned(),
        other => title(other),
    }
}

fn title(snake: &str) -> String {
    let s = snake.replace('_', " ");
    let mut chars = s.chars();
    chars.next().map(|c| c.to_uppercase().chain(chars).collect()).unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::permission_for;

    #[test]
    fn maps_resource_actions_to_abilities() {
        let p = |h: &str| permission_for(h).unwrap();
        assert_eq!(p("rustmin::http::handlers::users::index"), "users.view");
        assert_eq!(p("rustmin::http::handlers::users::store"), "users.create");
        assert_eq!(p("rustmin::http::handlers::users::edit"), "users.update");
        assert_eq!(p("rustmin::http::handlers::users::bulk_destroy"), "users.delete");
        assert_eq!(p("rustmin::http::handlers::reports::export_csv"), "reports.export_csv");
        assert_eq!(permission_for("redirect 302 Found → /admin"), None);
    }
}
