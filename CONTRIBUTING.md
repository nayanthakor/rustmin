# Contributing to Rustmin

Thanks for helping improve Rustmin. Bug reports, ideas and pull requests are all welcome.

## Getting set up

Follow the [quick start](README.md#quick-start), then run the frontend dev server next to the app:

```sh
npm run dev      # Vite, with React components updating in place
cargo run        # http://127.0.0.1:8080
```

## Before you open a pull request

1. Create a branch from `main`.
2. Run the checks:
   ```sh
   cargo clippy --all-targets
   cargo test
   npm run typecheck
   ```
3. Keep the theme free of UI libraries, and document new components in [docs/theme.md](docs/theme.md).
4. For UI changes, include screenshots in both dark and light modes.
5. Add a line to [CHANGELOG.md](CHANGELOG.md) under "Unreleased".

## Reporting bugs

Open an issue with the steps to reproduce, what you expected, and what happened. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.
