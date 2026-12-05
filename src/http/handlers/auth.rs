//! Sign in and sign out (session guard). Only `active` accounts may sign in.

use laravel::auth::Auth;
use laravel::hash::Password;
use laravel::model::update;
use laravel::prelude::*;
use laravel::validation::invalid;
use laravel::view::{View, view};
use serde_json::json;

use super::dashboard;
use crate::models::{Status, User};

#[laravel::input]
#[validate(anyone)]
pub struct Login {
    #[transform(lowercase)]
    #[validate(required, email)]
    email: String,
    #[validate(required)]
    password: Password,
    #[serde(default)]
    remember: bool,
}

#[laravel::auth::page(login)]
pub async fn show() -> View {
    view("auth.login", json!({ "page_title": "Sign in" }))
}

pub async fn login(auth: Auth<User>, form: Valid<Login>) -> laravel::Result<Redirect> {
    let Some(mut user) = auth.validate(&form.email, &form.password).await? else {
        invalid!(email => "These credentials do not match our records.");
    };
    if user.status != Status::Active {
        invalid!(email => "This account isn't active. Ask an administrator for access.");
    }
    auth.login(&user).remember(form.remember).await?;
    update!(user { last_login_at: laravel::now() }).await?;

    Ok(Redirect::intended(dashboard::index, ()))
}

pub async fn logout(auth: Auth<User>) -> laravel::Result<Redirect> {
    auth.logout().await?;
    Ok(Redirect::to("/login").with("status", "You've been signed out."))
}
