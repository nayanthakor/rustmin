use laravel::db::AnyTransaction;

pub async fn migrate(tx: &mut AnyTransaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("users", |table| {
            table.id();
            table.foreign_id("role_id").constrained();
            table.string("name");
            table.string("email").unique();
            table.string("password");
            table.remember_token();
            table.enumeration("status", ["active", "invited", "pending", "suspended"]).default("invited");
            table.string("team").nullable();
            table.text("note").nullable();
            table.boolean("two_factor").default(false);
            table.timestamp("last_login_at").nullable();
            table.timestamps();

            table.index(["status"]);
        })
        .await
}
