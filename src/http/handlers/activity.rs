use laravel::view::{View, view};
use serde_json::json;

use super::{shell, with};

pub async fn index() -> laravel::Result<View> {
    let data = json!({
        "events": [
            { "who": "Lena Park",   "initials": "LP", "action": "Published",  "target": "4 articles in “Release notes”", "ip": "10.0.4.21",  "when": "Dec 05, 2026 · 14:02", "tone": "green" },
            { "who": "Marcus Hale", "initials": "MH", "action": "Refunded",   "target": "Order #10482 ($310.00)",        "ip": "10.0.4.18",  "when": "Dec 05, 2026 · 13:46", "tone": "orange" },
            { "who": "Theo Grant",  "initials": "TG", "action": "Invited",    "target": "12 users to Content team",      "ip": "10.0.2.77",  "when": "Dec 05, 2026 · 12:58", "tone": "violet" },
            { "who": "System",      "initials": "SY", "action": "Backup",     "target": "Nightly database backup",       "ip": "—",          "when": "Dec 05, 2026 · 03:00", "tone": "indigo" },
            { "who": "Ava Moreno",  "initials": "AM", "action": "Updated",    "target": "Role “Editor” permissions",     "ip": "10.0.1.5",   "when": "Dec 04, 2026 · 17:21", "tone": "pink" },
            { "who": "Rita Okafor", "initials": "RO", "action": "Signed in",  "target": "New device (Windows, Chrome)",  "ip": "10.0.9.140", "when": "Dec 04, 2026 · 09:12", "tone": "gray" },
            { "who": "Ava Moreno",  "initials": "AM", "action": "Suspended",  "target": "User Rita Okafor",              "ip": "10.0.1.5",   "when": "Dec 03, 2026 · 16:40", "tone": "red" },
        ],
    });
    Ok(view("admin.activity", with(shell("activity", "Activity log").await?, data)))
}
