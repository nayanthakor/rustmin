use laravel::db::seeder;
use laravel::model::create;

use crate::access::*;
use crate::access::detection;
use crate::models::{Role, Status, User};

/// Seed roles and demo users. Every seeded account's password is `password`;
/// sign in as `ava@example.com` (Administrator).
#[seeder(default, without_events)]
pub async fn database() -> laravel::Result<()> {
    let roles: [(&str, &str, &str, bool, &[&str]); 5] = [
        ("Administrator", "Full access to everything, including roles", "pink", true, &[]),
        (
            "Manager",
            "Runs the team: manages users, reads the audit log",
            "violet",
            false,
            &[DASHBOARD_VIEW, USERS_VIEW, USERS_CREATE, USERS_UPDATE, USERS_DELETE, ROLES_VIEW, ACTIVITY_VIEW, SETTINGS_VIEW],
        ),
        ("Editor", "Works on content; can look people up", "indigo", false, &[DASHBOARD_VIEW, USERS_VIEW]),
        ("Support", "Helps customers: edits profiles, no deletes", "orange", false, &[DASHBOARD_VIEW, USERS_VIEW, USERS_UPDATE]),
        ("Analyst", "Read-only access to metrics and the audit log", "green", false, &[DASHBOARD_VIEW, ACTIVITY_VIEW]),
    ];

    let mut ids = Vec::new();
    for (name, description, tone, is_system, permissions) in roles {
        let role = create!(Role { name, description: Some(description.to_owned()), tone, is_system }).await?;
        role.sync_permissions(&permissions.iter().map(|p| (*p).to_owned()).collect::<Vec<_>>()).await?;
        ids.push(role.id);
    }
    let [admin, manager, editor, support, analyst] = ids[..] else { unreachable!() };

    let people = [
        ("Ava Moreno", "ava@example.com", admin, Status::Active, Some("Operations"), true),
        ("Theo Grant", "theo@example.com", editor, Status::Active, Some("Content"), false),
        ("Sofia Reyes", "sofia@example.com", editor, Status::Invited, Some("Content"), false),
        ("Marcus Hale", "marcus@example.com", manager, Status::Active, Some("Commerce"), true),
        ("Rita Okafor", "rita@example.com", analyst, Status::Suspended, Some("Operations"), false),
        ("Lena Park", "lena@example.com", editor, Status::Active, Some("Content"), false),
        ("Noah Fischer", "noah@example.com", support, Status::Pending, Some("Commerce"), false),
        ("Priya Shah", "priya@example.com", manager, Status::Active, Some("Content"), true),
        ("Jonas Weber", "jonas@example.com", support, Status::Active, Some("Operations"), false),
        ("Mia Rossi", "mia@example.com", editor, Status::Invited, Some("Content"), false),
        ("Kenji Sato", "kenji@example.com", analyst, Status::Active, Some("Commerce"), false),
        ("Chloe Martin", "chloe@example.com", support, Status::Pending, None, false),
    ];
    for (name, email, role_id, status, team, two_factor) in people {
        let team = team.map(str::to_owned);
        create!(User { name, email, password: "password", role_id, status, team, two_factor }).await?;
    }

    // Everything detected at install time counts as reviewed; later routes are flagged as new.
    detection::sync().await?;
    detection::review(&all().map(str::to_owned).collect::<Vec<_>>()).await?;

    Ok(())
}
