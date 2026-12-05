use laravel::inertia::{self, Page};

/// A living style guide for every component in the theme. Open to any signed-in user.
pub async fn components() -> Page {
    inertia::render("Components", ())
}
