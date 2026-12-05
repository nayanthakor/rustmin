//! Users: list (search, status tabs, role filter, pagination), create, edit, delete, bulk delete.
//!
//! Routes check the `users.*` permission. On top of that, these rules stop privilege escalation
//! and lock-outs:
//! - only members of the system role may grant it, or edit or delete its members;
//! - nobody can change their own role, deactivate themselves, or delete themselves;
//! - at least one active member of the system role always remains.

use std::collections::HashMap;

use laravel::auth::Authenticated;
use laravel::http::Response;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use laravel::inertia::{self, Page};
use serde_json::{Value, json};

use super::{toast, toast_error};
use crate::access::Grants;
use crate::models::{Role, Status, User};

const PER_PAGE: u64 = 10;

#[laravel::query]
pub struct Filters {
    pub q: Option<String>,
    pub status: Option<Status>,
    pub role: Option<i64>,
}

#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct StoreUser {
    #[validate(required, max_length(120))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email))]
    email: String,
    #[validate(required, min_length(8), max_length(128))]
    password: String,
    #[validate(required, exists(Role::id))]
    role_id: i64,
    status: Status,
    #[validate(max_length(80))]
    team: Option<String>,
    #[validate(max_length(1000))]
    note: Option<String>,
    #[serde(default)]
    two_factor: bool,
}

#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct UpdateUser {
    #[validate(required, max_length(120))]
    name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(255), unique(User::email, ignore = route("user")))]
    email: String,
    /// Leave blank to keep the current password.
    #[validate(min_length(8), max_length(128))]
    #[fill(skip)]
    password: Option<String>,
    #[validate(required, exists(Role::id))]
    role_id: i64,
    status: Status,
    #[validate(max_length(80))]
    team: Option<String>,
    #[validate(max_length(1000))]
    note: Option<String>,
    #[serde(default)]
    two_factor: bool,
}

#[laravel::input]
#[validate(anyone)]
pub struct BulkUsers {
    #[validate(required, min_items(1))]
    ids: Vec<i64>,
}

async fn roles_by_id() -> laravel::Result<HashMap<i64, Role>> {
    Ok(Role::query().order_by(Role::id).get().await?.into_iter().map(|r| (r.id, r)).collect())
}

/// Active members of the system role(s).
async fn active_admins() -> laravel::Result<Vec<i64>> {
    let system: Vec<i64> = Role::query().filter(Role::is_system.eq(true)).get().await?.into_iter().map(|r| r.id).collect();
    let users = User::query().filter(User::role_id.is_in(system) & User::status.eq(Status::Active)).get().await?;
    Ok(users.into_iter().map(|u| u.id).collect())
}

fn is_system(roles: &HashMap<i64, Role>, role_id: i64) -> bool {
    roles.get(&role_id).is_some_and(|r| r.is_system)
}

/// The users matching the list's search, status tab and role filter, newest first.
fn filtered(filters: &Filters) -> laravel::db::Builder<User> {
    let mut query = User::query();
    if let Some(q) = filters.q.as_deref() {
        query = query.filter(User::name.contains(q) | User::email.contains(q));
    }
    if let Some(status) = filters.status {
        query = query.filter(User::status.eq(status));
    }
    if let Some(role) = filters.role {
        query = query.filter(User::role_id.eq(role));
    }
    query.order_by(User::created_at.desc())
}

/// A user as the views need it: the model's columns plus display helpers.
fn row(user: &User, roles: &HashMap<i64, Role>) -> Value {
    let role = roles.get(&user.role_id);
    json!({
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "initials": user.initials(),
        "role_id": user.role_id,
        "role_label": role.map_or("—", |r| r.name.as_str()),
        "role_tone": role.map_or("gray", |r| r.tone.as_str()),
        "system": role.is_some_and(|r| r.is_system),
        "status": user.status,
        "status_label": user.status.label(),
        "tone": user.status.tone(),
        "team": user.team,
        "note": user.note,
        "two_factor": user.two_factor,
        "joined": user.created_at.strftime("%b %d, %Y").to_string(),
        "last_login": user.last_login_at.map(|t| t.strftime("%b %d, %H:%M").to_string()),
    })
}

/// Select options. The system role is offered only to its own members.
fn options(roles: &HashMap<i64, Role>, grants: &Grants) -> serde_json::Map<String, Value> {
    let mut list: Vec<&Role> = roles.values().filter(|r| grants.system || !r.is_system).collect();
    list.sort_by_key(|r| r.id);
    let mut map = serde_json::Map::new();
    map.insert("roles".into(), list.iter().map(|r| json!({ "value": r.id, "label": r.name, "system": r.is_system })).collect());
    map.insert("statuses".into(), Status::ALL.iter().map(|s| json!({ "value": s, "label": s.label() })).collect());
    map
}

/// Page props plus the select options.
fn with_options(mut data: Value, roles: &HashMap<i64, Role>, grants: &Grants) -> Value {
    if let Value::Object(map) = &mut data {
        map.extend(options(roles, grants));
    }
    data
}

pub async fn index(me: Authenticated<User>, Query(filters): Query<Filters>) -> laravel::Result<Page> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;

    let page = filtered(&filters).paginate(PER_PAGE).await?.with_query_string();

    let mut users = serde_json::to_value(&page).unwrap_or_default();
    users["data"] = page.items().iter().map(|u| row(u, &roles)).collect();

    let count = |status: Status| User::query().filter(User::status.eq(status)).count();
    let stats = json!({
        "total": User::query().count().await?,
        "active": count(Status::Active).await?,
        "pending": count(Status::Invited).await? + count(Status::Pending).await?,
        "suspended": count(Status::Suspended).await?,
    });

    // The role filter lists every role, including the system one.
    let mut all_roles: Vec<&Role> = roles.values().collect();
    all_roles.sort_by_key(|r| r.id);
    let data = json!({
        "users": users,
        "stats": stats,
        "filter_roles": all_roles.iter().map(|r| json!({ "value": r.id, "label": r.name })).collect::<Vec<_>>(),
        "filters": { "q": filters.q, "status": filters.status, "role": filters.role },
    });
    Ok(inertia::render("Users/Index", with_options(data, &roles, &grants)))
}

pub async fn create(me: Authenticated<User>) -> laravel::Result<Page> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;
    let default_role = roles.values().filter(|r| !r.is_system).map(|r| r.id).min();
    let data = json!({ "user": null, "default_role": default_role, "is_self": false });
    Ok(inertia::render("Users/Form", with_options(data, &roles, &grants)))
}

pub async fn store(me: Authenticated<User>, Valid(form): Valid<StoreUser>) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    if !grants.system && is_system(&roles_by_id().await?, form.role_id) {
        invalid!(role_id => "Only administrators can grant the administrator role.");
    }
    let user = create!(User { ..form }).await?;
    toast(format!("{} was added", user.name))?;
    Ok(Redirect::to("/admin/users"))
}

pub async fn edit(me: Authenticated<User>, user: User) -> laravel::Result<Page> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;
    laravel::abort_unless(grants.system || !is_system(&roles, user.role_id), 403)?;
    let data = json!({
        "user": row(&user, &roles),
        "is_self": user.id == me.id,
    });
    Ok(inertia::render("Users/Form", with_options(data, &roles, &grants)))
}

pub async fn update(me: Authenticated<User>, mut user: User, Valid(mut form): Valid<UpdateUser>) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;
    let was_admin = is_system(&roles, user.role_id) && user.status == Status::Active;
    let stays_admin = is_system(&roles, form.role_id) && form.status == Status::Active;

    if !grants.system && (is_system(&roles, user.role_id) || is_system(&roles, form.role_id)) {
        laravel::abort!(403);
    }
    if user.id == me.id {
        if form.role_id != user.role_id {
            invalid!(role_id => "You can't change your own role.");
        }
        if form.status != Status::Active {
            invalid!(status => "You can't deactivate your own account.");
        }
    }
    if was_admin && !stays_admin && active_admins().await?.len() <= 1 {
        invalid!(role_id => "At least one active administrator is required.");
    }

    let password = form.password.take();
    update!(user { ..form }).await?;
    if let Some(password) = password {
        update!(user { password }).await?;
    }
    toast(format!("{} was updated", user.name))?;
    Ok(Redirect::to("/admin/users"))
}

pub async fn destroy(me: Authenticated<User>, user: User) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;
    let back = Redirect::to("/admin/users");
    if user.id == me.id {
        toast_error("You can't delete your own account.")?;
        return Ok(back);
    }
    laravel::abort_unless(grants.system || !is_system(&roles, user.role_id), 403)?;
    let admins = active_admins().await?;
    if admins.contains(&user.id) && admins.len() <= 1 {
        toast_error("At least one active administrator is required.")?;
        return Ok(back);
    }
    let name = user.name.clone();
    user.delete().await?;
    toast(format!("{name} was deleted"))?;
    Ok(back)
}

pub async fn bulk_destroy(me: Authenticated<User>, Valid(form): Valid<BulkUsers>) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    let roles = roles_by_id().await?;
    let back = Redirect::to("/admin/users");

    let targets = User::query().filter(User::id.is_in(form.ids)).get().await?;
    if targets.iter().any(|u| u.id == me.id) {
        toast_error("You can't delete your own account. Unselect it and try again.")?;
        return Ok(back);
    }
    if !grants.system && targets.iter().any(|u| is_system(&roles, u.role_id)) {
        toast_error("Only administrators can delete administrators.")?;
        return Ok(back);
    }
    let admins = active_admins().await?;
    if admins.iter().all(|id| targets.iter().any(|u| u.id == *id)) {
        toast_error("At least one active administrator is required.")?;
        return Ok(back);
    }

    let deleted = User::destroy(targets.iter().map(|u| u.id).collect::<Vec<_>>()).await?;
    let noun = if deleted == 1 { "user" } else { "users" };
    toast(format!("Deleted {deleted} {noun}"))?;
    Ok(back)
}

/// CSV of the users matching the current filters. Needs `users.export` (detected from this
/// handler's name; no registration needed).
pub async fn export(Query(filters): Query<Filters>) -> laravel::Result<Response> {
    let roles = roles_by_id().await?;
    let cell = |v: &str| format!("\"{}\"", v.replace('"', "\"\""));
    let mut csv = String::from("id,name,email,role,status,team,two_factor,joined\n");
    for u in filtered(&filters).get().await? {
        let role = roles.get(&u.role_id).map_or("", |r| r.name.as_str());
        csv.push_str(&format!(
            "{},{},{},{},{},{},{},{}\n",
            u.id,
            cell(&u.name),
            cell(&u.email),
            cell(role),
            u.status.label(),
            cell(u.team.as_deref().unwrap_or("")),
            u.two_factor,
            u.created_at.strftime("%Y-%m-%d"),
        ));
    }
    Ok(Response::new(csv)
        .with_header("content-type", "text/csv; charset=utf-8")
        .with_header("content-disposition", "attachment; filename=\"users.csv\""))
}
