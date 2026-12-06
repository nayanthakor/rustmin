# Changelog

All notable changes to Rustmin are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added

- Code of conduct, accessibility statement, issue templates and a pull request template.

### Fixed

- The README and `llms.txt` now say permissions are named after each route's handler, not its URL.

## [1.0.0] - 2026-12-05

### Changed

- The UI is now an Inertia app with React and TypeScript, bundled by Vite. Pages are React components in `resources/js/pages`; the MiniJinja templates and the standalone `rustmin.js` were removed.
- Props shared with every page (signed-in user, permissions, nav counts, notifications) come from `HandleInertiaRequests`.
- Handlers flash toasts with `toast()` and `toast_error()`.
- 403, 404 and 419 render through an Inertia error page.

### Added

- FAQ, badges and a donation section in the README; `llms.txt`, `CITATION.cff`, `CONTRIBUTING.md` and `SECURITY.md`.

## [0.1.0]

### Added

- First release: admin panel on Laravel for Rust with session authentication, users, roles and route-detected permissions, escalation protection, a liquid glass theme in dark and light, and SQLite with demo seed data.

[Unreleased]: https://github.com/nayanthakor/rustmin/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/nayanthakor/rustmin/releases/tag/v1.0.0
