use laravel::auth::Auth;
use laravel::http::{Next, Request, Response, middleware};
use laravel::prelude::*;

use super::{Grants, registry};
use crate::models::{Status, User};

/// How `route:list` names [`authorize`]; the registry uses it to find guarded routes.
pub const AUTHORIZE: &str = concat!(module_path!(), "::authorize");

/// Runs on every admin page, after `Authenticate`: signs out accounts that are no longer active.
/// (The signed-in user and their permissions reach pages through `HandleInertiaRequests`.)
#[middleware]
pub async fn active(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Ok(Redirect::to("/login").into_response());
    };
    if user.status != Status::Active {
        auth.logout().await?;
        return Ok(Redirect::to("/login").with("error", "Your account isn't active.").into_response());
    }
    Ok(next.run(request).await)
}

/// Checks the permission derived from the matched route's handler (see `registry`). Routes in
/// this group need no further annotation; a route whose permission can't be derived is denied.
#[middleware]
pub async fn authorize(auth: Auth<User>, request: Request, next: Next) -> laravel::Result<Response> {
    let Some(user) = auth.user().await? else {
        return Ok(Redirect::to("/login").into_response());
    };
    let key = request.current_route().and_then(|route| registry::permission_for(route.handler()));
    let Some(key) = key else {
        laravel::abort!(403);
    };
    laravel::abort_unless(Grants::of(&user).await?.has(&key), 403)?;
    Ok(next.run(request).await)
}
