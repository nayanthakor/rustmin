use laravel::db::AnyTransaction;

/// Every permission key ever detected from the routes, so newly detected ones can be flagged
/// until an administrator reviews them.
pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("permissions", |table| {
            table.id();
            table.string("key").length(80).unique();
            table.timestamp("reviewed_at").nullable();
            table.timestamps();
        })
        .await
}
