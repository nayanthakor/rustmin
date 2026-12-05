//! Tracks which detected permissions are new (not yet reviewed) and which granted keys no longer
//! match any route (stale), for the notice on the roles pages.

use std::collections::BTreeSet;

use laravel::model::{create, update};

use super::all;
use crate::models::{PermissionRecord, RolePermission};

pub struct Detection {
    /// Detected keys an administrator hasn't reviewed yet, usually from newly added routes.
    pub new: Vec<String>,
    /// Keys still granted to a role, or recorded, whose route has since been removed.
    pub stale: Vec<String>,
}

/// Record keys detected since the last call and report new and stale ones.
pub async fn sync() -> laravel::Result<Detection> {
    let detected: BTreeSet<&str> = all().collect();
    let records = PermissionRecord::all().await?;
    let recorded: BTreeSet<&str> = records.iter().map(|r| r.key.as_str()).collect();

    let mut new: Vec<String> = records.iter().filter(|r| r.reviewed_at.is_none() && detected.contains(r.key.as_str())).map(|r| r.key.clone()).collect();
    for key in detected.iter().filter(|k| !recorded.contains(*k)) {
        let reviewed_at: Option<laravel::time::Timestamp> = None;
        // first_or_create: two requests may detect the same key at once.
        PermissionRecord::first_or_create(PermissionRecord::key.eq(*key), create!(PermissionRecord { key: *key, reviewed_at })).await?;
        new.push((*key).to_owned());
    }

    let granted: BTreeSet<String> = RolePermission::all().await?.into_iter().map(|r| r.permission).collect();
    let mut stale: BTreeSet<String> = granted.into_iter().filter(|k| !detected.contains(k.as_str())).collect();
    stale.extend(records.iter().filter(|r| !detected.contains(r.key.as_str())).map(|r| r.key.clone()));

    new.sort();
    Ok(Detection { new, stale: stale.into_iter().collect() })
}

/// Mark the given detected keys as reviewed.
pub async fn review(keys: &[String]) -> laravel::Result<()> {
    if keys.is_empty() {
        return Ok(());
    }
    update!(PermissionRecord::query().filter(PermissionRecord::key.is_in(keys.to_vec()) & PermissionRecord::reviewed_at.is_null()) {
        reviewed_at: laravel::now(),
    })
    .await?;
    Ok(())
}

/// Mark every new key reviewed and forget stale keys (revoking them from roles).
pub async fn review_all() -> laravel::Result<Detection> {
    let found = sync().await?;
    review(&found.new).await?;
    if !found.stale.is_empty() {
        RolePermission::query().filter(RolePermission::permission.is_in(found.stale.clone())).delete().await?;
        PermissionRecord::query().filter(PermissionRecord::key.is_in(found.stale.clone())).delete().await?;
    }
    Ok(found)
}
