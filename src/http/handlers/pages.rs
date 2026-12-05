use laravel::view::{View, view};

use super::shell;

/// A living style guide for every component in the theme. Open to any signed-in user.
pub async fn components() -> laravel::Result<View> {
    Ok(view("admin.components", shell("components", "UI components").await?))
}
