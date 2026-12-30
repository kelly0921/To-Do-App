# Shared agent instructions

Read docs/ai/workspace.md. This is static HTML/CSS/JavaScript; do not add a framework or package manager for routine work. Run `python scripts/agent-check.py` with Python3.9+ and Node, then use a fresh browser profile for functional checks. Existing tasks live in browser localStorage, not Git; never clear a user's storage. Serve only on localhost for development. Keep existing CDN references and demo assets unchanged. Use one branch per task and retain backup refs. Task fields render as text; this remains a local learning demo, not a hardened shared service.
