//! Access control: a user's grants and the middleware that enforces them.
//!
//! Permissions are detected from the routes (see [`registry`]): every route inside the
//! [`authorize`] group needs `{module}.{ability}`, derived from its handler. Roles (rows in
//! `roles`) hold a set of keys in `role_permissions`; each user has one role. The system role
//! (`roles.is_system`) holds every permission, including ones from routes added later.
//!
//! - Protect routes: put them in `route.middleware(access::authorize).group(..)`.
//! - Check in a handler: `Grants::of(&user).await?.has(access::USERS_DELETE)`.
//! - Check in a page: `auth.can["users.delete"]` (shared by `HandleInertiaRequests` with every page).

pub mod detection;
mod middleware;
pub mod registry;

use std::collections::BTreeSet;

use serde_json::{Map, Value};

pub use middleware::{active, authorize};
pub use registry::{all, catalog, is_known};

use crate::models::{Role, RolePermission, User};

// Keys used directly in code. They are ordinary derived keys (see `registry`), named here so a
// typo is a compile error.
pub const DASHBOARD_VIEW: &str = "dashboard.view";
pub const USERS_VIEW: &str = "users.view";
pub const USERS_CREATE: &str = "users.create";
pub const USERS_UPDATE: &str = "users.update";
pub const USERS_DELETE: &str = "users.delete";
pub const ROLES_VIEW: &str = "roles.view";
pub const ACTIVITY_VIEW: &str = "activity.view";
pub const SETTINGS_VIEW: &str = "settings.view";

/// The permissions a user holds through their role.
#[derive(Clone, Debug)]
pub struct Grants {
    pub system: bool,
    keys: BTreeSet<String>,
}

impl Grants {
    pub async fn of(user: &User) -> laravel::Result<Self> {
        let role = Role::find_or_fail(user.role_id).await?;
        Self::of_role(&role).await
    }

    pub async fn of_role(role: &Role) -> laravel::Result<Self> {
        if role.is_system {
            return Ok(Self { system: true, keys: all().map(str::to_owned).collect() });
        }
        let keys = role.permission_keys().await?.into_iter().filter(|k| is_known(k)).collect();
        Ok(Self { system: false, keys })
    }

    pub fn has(&self, key: &str) -> bool {
        self.system || self.keys.contains(key)
    }

    /// Whether every key in `keys` is held, so a user can't grant what they don't have.
    pub fn covers<'a>(&self, mut keys: impl Iterator<Item = &'a str>) -> bool {
        self.system || keys.all(|k| self.keys.contains(k))
    }

    /// `{"users.view": true, ...}` with every catalog key, for `can[...]` in views.
    pub fn to_view(&self) -> Value {
        let map: Map<String, Value> = all().map(|k| (k.to_owned(), Value::Bool(self.has(k)))).collect();
        Value::Object(map)
    }
}

impl Role {
    pub async fn permission_keys(&self) -> laravel::Result<Vec<String>> {
        let rows = RolePermission::query().filter(RolePermission::role_id.eq(self.id)).get().await?;
        Ok(rows.into_iter().map(|r| r.permission).collect())
    }

    /// Replace the role's permissions with `keys` (unknown keys are dropped).
    pub async fn sync_permissions(&self, keys: &[String]) -> laravel::Result<()> {
        use laravel::model::create;

        let wanted: BTreeSet<&str> = keys.iter().map(String::as_str).filter(|k| is_known(k)).collect();
        let current = self.permission_keys().await?;
        let stale: Vec<String> = current.iter().filter(|k| !wanted.contains(k.as_str())).cloned().collect();
        if !stale.is_empty() {
            RolePermission::query()
                .filter(RolePermission::role_id.eq(self.id) & RolePermission::permission.is_in(stale))
                .delete()
                .await?;
        }
        for key in wanted.into_iter().filter(|k| !current.iter().any(|c| c == k)) {
            create!(RolePermission { role_id: self.id, permission: key }).await?;
        }
        Ok(())
    }
}
