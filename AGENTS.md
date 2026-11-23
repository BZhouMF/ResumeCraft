# Project handoff

Before any task in this repository, read `PLAN.md` in full and continue from its current status.

Keep `PLAN.md` current whenever behavior, architecture, task status, risks, or verification results change. The file is the shared source of truth across conversations and agents.

Current state: the multi-manuscript workspace (start page, three-pane editor, live paginated preview with fit/zoom controls, bidirectional preview/form locator, local draft import/export and optional autosave) is implemented. Locator end-to-end tests are in `tests/run-locator-tests.mjs`; layout and app smoke tests are in `tests/run-layout-tests.mjs`. Print remains disabled by user request; image-based PDF export works. Next work is user acceptance and any follow-up polish; see M7 and M5 in `PLAN.md`.

Git is local-only. Do not add a remote or push unless the user explicitly asks.
