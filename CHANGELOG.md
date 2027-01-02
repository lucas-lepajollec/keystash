# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Settings panel: change the master password, auto-lock after inactivity, reveal delay, session duration, sign out other devices, theme (system, light, dark) and language.
- Show or hide the password while typing it.

### Changed
- Cleaner interface with the same layout: larger text, aligned rows, and monospace only for secret values.
- New master passwords need at least 12 characters. Existing passwords keep working.

### Fixed
- Form labels and dialog backdrops had no style.
- Pressing Enter on a button could copy the selected secret instead.
- Login errors were always shown in English.
- A value that cannot be decrypted is reported instead of being copyable as text.

### Security
- Update Next.js to 16.5.3, which fixes two critical remote code execution advisories, and refresh the other dependencies.
- The plain value is no longer placed in the page while it is masked.
- Limit password attempts in total, not only per address, and count them before the check.
- Refuse writes coming from another origin. Add a Content-Security-Policy and other security headers.
- Mark the session cookie `Secure` behind an HTTPS reverse proxy.
- Restrict the database files to the service account, and write changes into `keystash.db` immediately so that a copy of it is complete.
- Refuse a malformed master key, and never generate a new key while the vault holds secrets.
- Update Vitest to 5.0.4 and align Node 22 types; development requires Node 22.12 or newer in the Node 22 line.

## [0.1.0] - 2026-09-28

### Added
- First public release of KeyStash.
- AES-256-GCM encryption at rest with separate auto-generated master key.
- Argon2id master password authentication and session management.
- Instant search (`/` or `Ctrl+K`) and zero-latency single-click copy.
- Masked secret previews with temporary reveal/hide toggle.
- Category filters (AI, Development, Infrastructure, Finance, Other, and custom) and tags.
- Quad-lingual UI supporting English (default), French, Spanish, and German.
- Single-container Docker deployment with persistent SQLite storage and ADR 0008 port mapping (`2509:2509`).
- Complete test suite, type checking, and reproducible build pipeline.
