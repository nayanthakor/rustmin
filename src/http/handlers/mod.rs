//! Request handlers. Users, roles and sign-in are real (SQLite via `crate::models`); the
//! dashboard and activity pages still show demo content. Access is enforced per route in
//! `routes/web.rs`, and `access::share` gives every admin view `me` and `can`.

pub mod activity;
pub mod auth;
pub mod dashboard;
pub mod pages;
pub mod roles;
pub mod settings;
pub mod users;

use serde_json::{Value, json};

use crate::models::User;

/// Data every admin page needs: the active nav item, nav counts, header notifications.
pub(crate) async fn shell(active: &str, title: &str) -> laravel::Result<Value> {
    let users = User::query().count().await?;
    Ok(json!({
        "page_title": title,
        "active": active,
        "nav_counts": { "users": users },
        "notifications": [
            { "text": "Refund #10482 needs review",     "when": "18 min ago", "icon": "alert",        "tone": "orange", "href": "#" },
            { "text": "12 new users signed up today",   "when": "1 h ago",    "icon": "users",        "tone": "violet", "href": "/admin/users" },
            { "text": "Nightly backup completed",       "when": "6 h ago",    "icon": "check-circle", "tone": "green",  "href": "/admin/activity" },
        ],
    }))
}

/// Merge page data into the shell data.
pub(crate) fn with(mut base: Value, extra: Value) -> Value {
    if let (Value::Object(base), Value::Object(extra)) = (&mut base, extra) {
        base.extend(extra);
    }
    base
}
