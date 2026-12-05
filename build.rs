// Rebuild when migrations are added or removed: `migrations!` reads the directory at compile time.
fn main() {
    println!("cargo::rerun-if-changed=database/migrations");
}
