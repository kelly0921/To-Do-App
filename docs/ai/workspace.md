# Shared workspace

Migration date: 2026-12-29 America/Chicago.

## Plan recorded before implementation

Preserve master at 948499cf2340de323d94d8d78168dfca7bcb4fe6 and its dated backup. This is a static HTML/CSS/JavaScript app: add shared instructions and a local syntax/asset/HTTP check, with no package manager or build framework. Leave the demo GIF and all existing app files unchanged.

## Research
- [Claude project instructions](https://code.claude.com/docs/en/memory): keep durable shared instructions and import them from CLAUDE.md.
- [Developer AGENTS.md discussion](https://github.com/anthropics/claude-code/issues/995): one shared instruction file avoids provider-specific drift.
- [Python local HTTP server](https://docs.python.org/3/library/http.server.html): serve a specified directory bound to 127.0.0.1 for development, not production.

## Continue

Run python scripts/agent-check.py with Python3 and Node available. For manual use: python -m http.server 8000 --bind 127.0.0.1, then open http://127.0.0.1:8000. Use a fresh browser profile for sample tasks. Existing tasks live only in that browser origin's localStorage key data and are not backed up by Git; export real local data before changing origin or clearing storage.

The existing Bootstrap/Font Awesome assets load from CDNs and need network access. User text is rendered through innerHTML, so this learning demo is not suitable for untrusted/shared input without hardening. No redesign, dependency upgrade, data migration or hosting change is included.

## Validation

Passed on Linux: JavaScript syntax, both local asset references, and byte-exact localhost responses for index.html/main.js/style.css. CDN availability, visual rendering, browser persistence and full add/edit/delete behavior are not claimed tested here.

## Browser follow-up

The [follow-up plan](browser-followup-2026-12-29.md) fixes cancelling an edit deleting the saved task, removes recursive submission, and renders task fields as literal text. Existing storage keys and record shape are retained; invalid/unreadable storage is not overwritten. Hosted isolated Chromium acceptance covers existing records, add/reload/edit/cancel/delete and literal text. This does not migrate the owner’s localStorage or verify CDN uptime.
