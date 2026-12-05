//! Roles: list with a permission matrix, create (optionally cloned from a role), edit, delete.
//!
//! The permissions come from the routes (`access::registry`). Ones that no role has been given
//! yet, usually from newly added routes, are flagged "new" so an administrator can assign them.
//!
//! Escalation rules on top of the `roles.*` route permissions:
//! - a role can only be given permissions the editor holds themselves;
//! - only members of the system role may edit the system role or their own role;
//! - the system role always holds every permission and can't be deleted;
//! - a role with members can't be deleted until they're moved to another role.

use std::collections::{BTreeSet, HashMap};

use laravel::auth::Authenticated;
use laravel::model::{create, update};
use laravel::prelude::*;
use laravel::validation::invalid;
use laravel::view::{View, view};
use serde_json::{Value, json};

use super::{shell, with};
use crate::access::{self, Grants, detection};
use crate::models::{Role, User};

pub const TONES: [&str; 8] = ["pink", "violet", "indigo", "orange", "green", "red", "yellow", "gray"];

#[laravel::query]
pub struct CreateQuery {
    /// Clone the permissions of this role.
    pub from: Option<i64>,
}

#[laravel::input(fills = Role)]
#[validate(anyone)]
pub struct StoreRole {
    #[validate(required, max_length(60), unique(Role::name))]
    name: String,
    #[validate(max_length(255))]
    description: Option<String>,
    #[validate(required, one_of("pink", "violet", "indigo", "orange", "green", "red", "yellow", "gray"))]
    tone: String,
    #[serde(default)]
    #[fill(skip)]
    permissions: Vec<String>,
}

#[laravel::input(fills = Role)]
#[validate(anyone)]
pub struct UpdateRole {
    #[validate(required, max_length(60), unique(Role::name, ignore = route("role")))]
    name: String,
    #[validate(max_length(255))]
    description: Option<String>,
    #[validate(required, one_of("pink", "violet", "indigo", "orange", "green", "red", "yellow", "gray"))]
    tone: String,
    #[serde(default)]
    #[fill(skip)]
    permissions: Vec<String>,
}

/// Members per role id.
async fn members() -> laravel::Result<HashMap<i64, Vec<User>>> {
    let mut map: HashMap<i64, Vec<User>> = HashMap::new();
    for user in User::query().order_by(User::name).get().await? {
        map.entry(user.role_id).or_default().push(user);
    }
    Ok(map)
}

pub async fn index(me: Authenticated<User>) -> laravel::Result<View> {
    let grants = Grants::of(&me).await?;
    let roles = Role::query().order_by(Role::id).get().await?;
    let members = members().await?;
    let total = access::all().count();

    let mut cards = Vec::new();
    let mut role_grants = Vec::new();
    for role in &roles {
        let held = Grants::of_role(role).await?;
        let people = members.get(&role.id).map(Vec::as_slice).unwrap_or_default();
        let editable = grants.system || (!role.is_system && role.id != me.role_id);
        cards.push(json!({
            "id": role.id,
            "name": role.name,
            "description": role.description,
            "tone": role.tone,
            "system": role.is_system,
            "members": people.len(),
            "faces": people.iter().take(4).map(|u| json!({ "initials": u.initials(), "name": u.name })).collect::<Vec<_>>(),
            "granted": access::all().filter(|k| held.has(k)).count(),
            "editable": editable,
            "deletable": editable && !role.is_system,
        }));
        role_grants.push(held);
    }

    let found = detection::sync().await?;
    let fresh = found.new.clone();
    let matrix: Vec<Value> = access::catalog()
        .iter()
        .map(|group| {
            json!({
                "label": group.label,
                "icon": group.icon,
                "rows": group.permissions.iter().map(|p| json!({
                    "label": p.label,
                    "key": p.key,
                    "routes": p.routes,
                    "new": fresh.contains(&p.key),
                    "grants": role_grants.iter().map(|g| g.has(&p.key)).collect::<Vec<_>>(),
                })).collect::<Vec<_>>(),
            })
        })
        .collect();

    let data = json!({
        "roles": cards,
        "matrix": matrix,
        "total_permissions": total,
        "new_permissions": found.new,
        "stale_permissions": found.stale,
    });
    Ok(view("admin.roles.index", with(shell("roles", "Roles & permissions").await?, data)))
}

fn form_data(role: Option<&Role>, granted: &BTreeSet<String>, grants: &Grants, members: usize, fresh: &[String]) -> Value {
    json!({
        "role": role.map(|r| json!({ "id": r.id, "name": r.name, "description": r.description, "tone": r.tone, "system": r.is_system })),
        "granted": granted,
        "members": members,
        "catalog": access::catalog(),
        "new_permissions": fresh,
        "tones": TONES,
        // Permissions the editor may hand out; the rest render disabled.
        "grantable": access::all().filter(|k| grants.has(k)).collect::<Vec<_>>(),
    })
}

pub async fn create(me: Authenticated<User>, Query(query): Query<CreateQuery>) -> laravel::Result<View> {
    let grants = Grants::of(&me).await?;
    let mut granted = BTreeSet::new();
    if let Some(id) = query.from
        && let Some(source) = Role::find(id).await?
    {
        let held = Grants::of_role(&source).await?;
        granted = access::all().filter(|k| held.has(k)).map(str::to_owned).collect();
    }
    let mut data = form_data(None, &granted, &grants, 0, &detection::sync().await?.new);
    data["action"] = json!("/admin/roles");
    data["method"] = json!("POST");
    Ok(view("admin.roles.form", with(shell("roles", "New role").await?, data)))
}

/// Unknown keys dropped; fails when asking for permissions the editor doesn't hold.
fn checked(grants: &Grants, keys: Vec<String>) -> laravel::Result<Vec<String>> {
    let keys: Vec<String> = keys.into_iter().filter(|k| access::is_known(k)).collect();
    if !grants.covers(keys.iter().map(String::as_str)) {
        invalid!(permissions => "You can only grant permissions you have yourself.");
    }
    Ok(keys)
}

pub async fn store(me: Authenticated<User>, Valid(mut form): Valid<StoreRole>) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    let keys = checked(&grants, std::mem::take(&mut form.permissions))?;
    let role = create!(Role { ..form }).await?;
    role.sync_permissions(&keys).await?;
    detection::review(&keys).await?;
    Ok(Redirect::to("/admin/roles").with("status", format!("Role \"{}\" was created", role.name)))
}

fn may_edit(me: &User, grants: &Grants, role: &Role) -> bool {
    grants.system || (!role.is_system && role.id != me.role_id)
}

pub async fn edit(me: Authenticated<User>, role: Role) -> laravel::Result<View> {
    let grants = Grants::of(&me).await?;
    laravel::abort_unless(may_edit(&me, &grants, &role), 403)?;
    let held = Grants::of_role(&role).await?;
    let granted = access::all().filter(|k| held.has(k)).map(str::to_owned).collect();
    let count = User::query().filter(User::role_id.eq(role.id)).count().await?;
    let mut data = form_data(Some(&role), &granted, &grants, count as usize, &detection::sync().await?.new);
    data["action"] = json!(format!("/admin/roles/{}", role.id));
    data["method"] = json!("PUT");
    Ok(view("admin.roles.form", with(shell("roles", "Edit role").await?, data)))
}

pub async fn update(me: Authenticated<User>, mut role: Role, Valid(mut form): Valid<UpdateRole>) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    laravel::abort_unless(may_edit(&me, &grants, &role), 403)?;
    let keys = checked(&grants, std::mem::take(&mut form.permissions))?;
    update!(role { ..form }).await?;
    // The system role implicitly holds everything; its rows aren't used.
    if !role.is_system {
        role.sync_permissions(&keys).await?;
        detection::review(&keys).await?;
    }
    Ok(Redirect::to("/admin/roles").with("status", format!("Role \"{}\" was updated", role.name)))
}

pub async fn destroy(me: Authenticated<User>, role: Role) -> laravel::Result<Redirect> {
    let grants = Grants::of(&me).await?;
    let back = Redirect::to("/admin/roles");
    if role.is_system {
        return Ok(back.with("error", "The system role can't be deleted."));
    }
    laravel::abort_unless(may_edit(&me, &grants, &role), 403)?;
    let count = User::query().filter(User::role_id.eq(role.id)).count().await?;
    if count > 0 {
        let noun = if count == 1 { "member" } else { "members" };
        return Ok(back.with("error", format!("\"{}\" still has {count} {noun}. Move them to another role first.", role.name)));
    }
    let name = role.name.clone();
    role.delete().await?;
    Ok(back.with("status", format!("Role \"{name}\" was deleted")))
}

/// "Mark as reviewed": clears the new-permission notice and forgets keys whose routes are gone.
pub async fn review() -> laravel::Result<Redirect> {
    let found = detection::review_all().await?;
    let mut parts = Vec::new();
    if !found.new.is_empty() {
        parts.push(format!("{} new reviewed", found.new.len()));
    }
    if !found.stale.is_empty() {
        parts.push(format!("{} removed", found.stale.len()));
    }
    let message = if parts.is_empty() { "Nothing to review".to_owned() } else { format!("Permissions: {}", parts.join(", ")) };
    Ok(Redirect::to("/admin/roles").with("status", message))
}
