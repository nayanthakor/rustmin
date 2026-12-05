use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("role_permissions", |table| {
            table.id();
            table.foreign_id("role_id").constrained().cascade_on_delete();
            // A key from the catalog in `src/access/mod.rs`, such as `users.update`.
            table.string("permission").length(80);

            table.unique(["role_id", "permission"]);
        })
        .await
}
