use laravel::auth::{Authenticatable, RememberToken};
use laravel::hash::PasswordHash;
use laravel::model::model;
use laravel::prelude::*;
use laravel::time::Timestamp;
use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize, Enum)]
#[serde(rename_all = "snake_case")]
pub enum Status {
    Active,
    Invited,
    Pending,
    Suspended,
}

impl Status {
    pub const ALL: [Status; 4] = [Status::Active, Status::Invited, Status::Pending, Status::Suspended];

    pub fn label(self) -> &'static str {
        match self {
            Status::Active => "Active",
            Status::Invited => "Invited",
            Status::Pending => "Pending",
            Status::Suspended => "Suspended",
        }
    }

    /// Theme tone used for the status badge.
    pub fn tone(self) -> &'static str {
        match self {
            Status::Active => "green",
            Status::Invited => "violet",
            Status::Pending => "orange",
            Status::Suspended => "red",
        }
    }
}

#[model]
#[derive(Authenticatable)]
pub struct User {
    pub id: i64,
    pub role_id: i64,
    pub name: String,
    pub email: String,
    #[serde(skip)]
    pub password: PasswordHash,
    #[serde(skip)]
    pub remember_token: Option<RememberToken>,
    #[default]
    pub status: Status,
    pub team: Option<String>,
    pub note: Option<String>,
    #[default]
    pub two_factor: bool,
    pub last_login_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl User {
    pub fn initials(&self) -> String {
        self.name
            .split_whitespace()
            .filter_map(|w| w.chars().next())
            .take(2)
            .collect::<String>()
            .to_uppercase()
    }
}
