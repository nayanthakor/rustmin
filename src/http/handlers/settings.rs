use laravel::view::{View, view};

use super::shell;

pub async fn index() -> laravel::Result<View> {
    Ok(view("admin.settings", shell("settings", "Settings").await?))
}
