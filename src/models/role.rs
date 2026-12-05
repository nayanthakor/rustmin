use laravel::model::model;
use laravel::time::Timestamp;

#[model]
pub struct Role {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    #[default]
    pub tone: String,
    #[default]
    pub is_system: bool,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

/// One permission key granted to a role. Keys come from the routes; see `crate::access::registry`.
#[model]
pub struct RolePermission {
    pub id: i64,
    pub role_id: i64,
    pub permission: String,
}

/// A permission key detected from the routes; `reviewed_at` is set once an administrator has
/// seen it. See `crate::access::detection`.
#[model(table = "permissions")]
pub struct PermissionRecord {
    pub id: i64,
    pub key: String,
    pub reviewed_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}
