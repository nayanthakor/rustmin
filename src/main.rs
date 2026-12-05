//! Rustmin — a general-purpose admin panel boilerplate on Laravel for Rust.
//!
//! `cargo run` serves the app; `cargo run -- <command>` runs a console command, for example
//! `cargo run -- migrate`, `cargo run -- db:seed` or `cargo run -- route:list`.

use std::process::ExitCode;

use laravel::inertia;
use laravel::model;
use laravel::prelude::*;

mod access;
mod http;
mod models;
mod routes;

#[path = "../database/seeders/mod.rs"]
mod seeders;

laravel::db::migrations!(fn migrations = "database/migrations");

fn main() -> ExitCode {
    let app = Application::configure()
        .with_migrations(migrations())
        // Laravel auto-discovers seeders only in a crate named `app`; this crate is `rustmin`.
        .with_seeders(|seeders, _| {
            seeders.discover(env!("CARGO_CRATE_NAME"));
        })
        .with_auth(|auth, _| {
            auth.session::<model::Users<models::User>>();
            // Like seeders, `#[laravel::auth::page]` marks are auto-discovered only in `app`.
            auth.discover(env!("CARGO_CRATE_NAME"));
        })
        .with_middleware(|middleware, _| {
            middleware.web(|web| {
                web.append(inertia::middleware(http::middleware::HandleInertiaRequests));
            });
        })
        .with_routing(|routing, _| {
            routing.web(routes::web);
        })
        .try_create();

    match app {
        Ok(app) => {
            // Detect permissions from the registered routes before serving or running commands.
            access::registry::init(app.routes());
            app.run()
        }
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}
