# Project handoff

Before any task in this repository, read `PLAN.md` in full and continue from its current status.

Keep `PLAN.md` current whenever behavior, architecture, task status, risks, or verification results change. The file is the shared source of truth across conversations and agents.

Current state: the multi-manuscript workspace (start page, three-pane editor, live paginated preview with fit/zoom controls, bidirectional preview/form locator, local draft import/export and optional autosave) is implemented, along with per-manuscript display toggles (profile fields plus optional qualifications, academic output, research funding & conferences, campus, honors and self-intro sections), section ordering, sidebar density, accent color / page font scale, template-declared layout variants, and structured professional qualifications. All repeatable form sections now require clicking an add button before a blank entry appears; add buttons sit at the bottom of each list and major cards carry short helper descriptions. Research projects and teaching reuse the existing projects and campus sections; D6 adds a single `research[]` array for grants and conferences. The regression suite is 17 entries under `tests/` (see `tests/README.md`); browser tests default to Chrome at `C:\Program Files\Google\Chrome\Application\chrome.exe` (override with `CHROME_PATH`). Print remains disabled by user request; image-based PDF export works. Next work is user acceptance of D6 / form UX and any follow-up polish; see `PLAN.md`.

Git remote `origin` points at `https://github.com/BZhouMF/ResumeCraft` (public). Commit locally as usual; push only when the user explicitly asks.
