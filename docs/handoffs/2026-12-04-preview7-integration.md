# Preview 7 React integration review — December 4, 2026

Branch: `codex/preview7-integration-20261204`. Base: `5855bc962450790db16e80f450662b1f8894a569` (`codex/pi-kiosk-profile-20261204`, PR #11). PRs #1–11 were open/unmerged when inspected. Main does not contain the customized project. No other session's branch was overwritten.

## What is available for review

Open `/panel/cribbiler` on an instance built from this branch. The accepted Preview 7 geometry and four light/dark palettes are ported into React. Existing `/panel` is retained. New CSS classes and tokens are scoped so the original styles cannot change the new screen or vice versa.

- Home, day/week/month calendar, tasks and shopping, messages, room-first House and photo frame.
- One on-screen keyboard for text/date/time/PIN fields; physical keyboard still works. Parent setup has a separate phone layout. Original parent sign-in is enforced on both management UI and APIs; session changes refresh App's existing session reader.
- Tasks read/write the original definitions and completion history. Manual recurring habits remain checkable; activities supplied by another module remain managed by that activity. Original per-person/parent PIN verification, attempt budgets and short-lived wall sessions are reused. Parent name edits preserve assignments unless explicitly reassigned.
- Calendar uses original local/connected-feed APIs and PIN/write ownership checks. Local events can be created/edited/removed without external credentials; imported events remain subject to the existing ownership restriction. Current/next uses the house timezone, all-day/DST boundaries and a 24-hour next-event window.
- Shopping supports independently named store lists. The virtual Groceries list bridges canonical `grocery_items` for existing voice/household integrations; check-off retains its history. Store-specific lists own separate items. Removing a store removes its own items only.
- Typed messages and six-color vector drawings persist. White note paper remains fixed across all themes. Household settings store display names, initials, cropped pictures, order and two room quick selections without renaming login accounts. Pictures are resized locally and validated by media magic bytes on the server.
- Frame has a compact bold clock above the date, high/low and condition glyph, current/next lines only when present, a faint small touch hint and configurable task reminders between photos. Display preferences remain local to each browser.
- New `cribbiler` module owns five additive tables. Every owned table participates in export/restore, with rollback on malformed input. Parent settings remain family-only/admin-gated; household reads containing messages/pictures and all wall writes use the existing trusted-network fence, with audited mutations.

## Deliberate limits / next work

This is an integration review, not the finished Christmas beta. The House screen currently controls the capabilities exposed by the original mappings: light/switch toggles and media play/pause. Advanced dimmer, fan, climate, lock/garage and full media controls, device discovery and configurable rooms still need the next implementation pass. Empty filters are not simulated controls.

Connections shows existing integration status and links to original settings. Credential setup, Immich album discovery and pairing, external calendar setup, voice/Assist pairing and final monitor/microphone placement remain pending. Reuse the existing HA Cloud STT, LLM and Pocket TTS pipeline. Do not change audio routing or reinstall the OS.

Before treating the review as ready, verify imported-event read-only messaging, overnight/multi-day event editing, task step handling, concurrent settings edits, picture selection and real touch swipes/drawing on the Pi. The fixed wall scales to smaller landscape screens; only Parent Settings has a phone layout.

## Verification actually performed

- Direct TypeScript compiler check and Vite production build passed; existing bundle-size warning remains.
- `verify-custom --no-tsc` passed. Windows Bun 1.4.5's `bunx` wrapper fails with `EBADF accessing temporary directory`, so direct local compiler/Vite entry points were used. Dependencies were restored from the exact lockfile with SHA-512 checks; dependency manifests are unchanged.
- New backend/model tests, registry/navigation checks and full-module export/restore checks pass in focused runs. Most recent focused group: 59 pass, 0 fail, 419 assertions. It includes round icon and fixed-artifact checks after the discovered regressions were corrected.
- Isolated seed/export, two-generation restore-drill and golden roundtrip passed. No live database was seeded or used. Non-empty Cribbiler fixtures cover all five new tables in the whole-app roundtrip.
- Full Windows suite attempted: 3347 pass, 3 skip, 201 fail, 1 error. Unmodified base in an isolated Windows checkout: 3337 pass, 3 skip, 199 fail, 1 error. The two additional named failures were round checkbox glyphs and CRLF in generated SVG comparisons; both subsequently pass focused checks. Inherited Windows path/shell/file-lock failures remain. **Do not call the full suite green.** Linux/Pi checks are pending.
- Browser review used an isolated generic fixture database: touchscreen note keyboard, message persistence, independent store/item persistence, task PIN completion, calendar creation/edit/reload, parent profile save, parent lock and sign-in refresh succeeded. Wall canvas measured exactly 1920×1080 with no document overflow. Bright Morning heading contrast and original CSS bleed were corrected. Parent phone setup was inspected at 390×844 with every keyboard key inside the viewport. House grid containment was corrected and checked at 1280×800, including its header, content and five-tab navigation; physical touch remains unverified. [Review image](images/2026-12-04-cribbiler-integration.jpg) uses generic synthetic fixtures, not household data.
- The existing media-clean check rejected even the five public Pi templates. It now permits only that exact template inventory; empty/private deployment directories and extra files are still rejected, with a regression check.
- CI trigger now includes PRs targeting the project's stacked `codex/**` and `home/**` branches, plus manual dispatch. Linux results have not yet been observed.

## Safe Pi review sequence

Assistant SSH is still denied by this session's network permissions. No Pi files, service, kiosk profile, audio, database or credentials were changed here. Do not re-run install/seed/reset-family on the working instance.

1. Complete Linux validation before deployment. Confirm the Pi checkout is clean and record its current branch/commit. Stop if another session has uncommitted work.
2. Take a verified application checkpoint with the existing `bun run snapshot` before applying migrations. Default destination is `~/Backups/burrow`; copy it to the agreed PC backup folder and verify the snapshot hash against `snapshot-verified.json`. The earlier configuration-only backup and reported SD image are separate checkpoints. Snapshot defaults assume the standard database/media layout; inspect custom environment paths first.
3. Fetch the integration branch and create a separate local review branch from it. Do not force-reset the existing home branch. Run frozen install, verify-custom, direct typecheck, build and the required tests. Never seed the real database for tests; export/drill gates require isolated paths.
4. After checks pass, restart the existing `cribbiler.service` to apply additive migrations and serve the build. Open `/panel/cribbiler` manually. Original `/panel` is the fallback; leave kiosk autostart pointed there during the first review.
5. Verify touch typing, PIN completion, calendar CRUD, store lists, notes/drawings, frame reminders and reboot behavior on the smaller touch display. Switch the kiosk only after the user accepts this screen. No repeated service installer or keyring/audio changes are needed.

For code rollback use the recorded previous checkout after stopping the service, preserving data. Do not automatically restore an older database over newer household edits; the additive tables are compatible with the retained original screen. A real recovery restore needs a separately reviewed destination and the verified backup.

## Product direction retained for the next session

After the dashboard demo, restate the agreed core: photo frame/history, family calendar/countdowns, per-person tasks/PINs, store shopping lists, typed/drawn messages, room/device/media controls, HA voice, household/display settings and reliable backup/recovery. Map inherited code/tests/dependencies to that inventory, then remove unused subsystems in reviewed increments. Consolidate stacked Git work without rewriting history or removing upstream attribution/recovery evidence.

Future review requests: a dedicated same-calendar-day photo-history view, the next important family birthday countdown, and optional animations for Christmas, New Year, Easter, July 4, Halloween, Thanksgiving and birthdays. Target a dependable Christmas 2026 beta. No real birthdays or family pictures are assumed or committed; animation performance/reduced motion must be reviewed on the Pi.
