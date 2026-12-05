//! Inertia setup: the props every page receives, and the component that renders errors.

use laravel::inertia::{self, Props, props};
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::access::Grants;
use crate::models::{Role, User};

pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    /// Shared with every page. `auth` is `null` for guests; signed-in pages also get the
    /// signed-in user (`auth.user`), their permissions (`auth.can`) and the header's data.
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let session = request.session()?;
        // Session flashes set by redirects that run before Inertia (sign-out, deactivated accounts).
        let status = session.get::<String>("status");
        let error = session.get::<String>("error");

        let user: Option<User> = request.user().await?;
        let (auth, nav, notifications) = match user {
            Some(user) => (signed_in(&user).await?, json!({ "users": User::query().count().await? }), notifications()),
            None => (Value::Null, Value::Null, json!([])),
        };

        Ok(props! {
            app_name => laravel::config().app.name.clone(),
            auth,
            nav,
            notifications,
            status,
            error,
        })
    }

    fn error_page(&self) -> Option<&str> {
        Some("Error")
    }
}

async fn signed_in(user: &User) -> laravel::Result<Value> {
    let grants = Grants::of(user).await?;
    let role = Role::find_or_fail(user.role_id).await?;
    Ok(json!({
        "user": {
            "id": user.id,
            "name": user.name,
            "first_name": user.name.split_whitespace().next().unwrap_or(&user.name),
            "email": user.email,
            "initials": user.initials(),
            "role": role.name,
            "role_tone": role.tone,
            "system": grants.system,
        },
        "can": grants.to_view(),
    }))
}

/// Demo notifications for the header bell.
fn notifications() -> Value {
    json!([
        { "text": "Refund #10482 needs review",   "when": "18 min ago", "icon": "alert",        "tone": "orange", "href": "#" },
        { "text": "12 new users signed up today", "when": "1 h ago",    "icon": "users",        "tone": "violet", "href": "/admin/users" },
        { "text": "Nightly backup completed",     "when": "6 h ago",    "icon": "check-circle", "tone": "green",  "href": "/admin/activity" },
    ])
}
