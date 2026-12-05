//! Request handlers. Each page handler renders an Inertia page component from
//! `resources/js/pages`; shared data (signed-in user, permissions, header) comes from
//! `http::middleware::HandleInertiaRequests`. Access is enforced per route in `routes/web.rs`.

pub mod activity;
pub mod auth;
pub mod dashboard;
pub mod pages;
pub mod roles;
pub mod settings;
pub mod users;

use laravel::inertia;
use serde_json::json;

/// Show a success toast on the next page.
pub(crate) fn toast(message: impl Into<String>) -> laravel::Result<()> {
    inertia::flash("toast", json!({ "message": message.into(), "tone": "green" }))
}

/// Show an error toast on the next page.
pub(crate) fn toast_error(message: impl Into<String>) -> laravel::Result<()> {
    inertia::flash("toast", json!({ "message": message.into(), "tone": "red" }))
}
