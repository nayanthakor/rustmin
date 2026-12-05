use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("roles", |table| {
            table.id();
            table.string("name").length(60).unique();
            table.string("description").nullable();
            table.string("tone").length(20).default("violet");
            // The system role holds every permission, can't be deleted, and only its own
            // members may grant it.
            table.boolean("is_system").default(false);
            table.timestamps();
        })
        .await
}
