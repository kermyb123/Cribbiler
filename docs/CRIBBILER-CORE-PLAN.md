# Cribbiler core delivery plan — December 5, 2026

User-approved direction: a new Cribbiler repository; preserve this Burrow fork as reference. Start with an empty household after a verified backup. Replace inherited usernames/passwords with household profiles and PIN access. No live data or credentials have been reset by this plan.

Target: installed usable beta Friday, December 11, 2026. Priorities below supersede earlier plans that put HA, LLM or broad inherited feature parity in the beta critical path.

## What Cribbiler is

A local-first touchscreen family photo frame and organizer, hosted on the existing Pi 5. The approved Cribbiler appearance, touch keyboard, palettes and responsive settings are the visual baseline. It must remain useful without Home Assistant or an LLM.

| Order | Deliverable | Done means |
|---|---|---|
| 0 | Current calendar/photo corrections | Compact full-month overview; day tap opens complete agenda; current/next highlighting retained; 5s/15s/30s/1m/5m/15m/30m slides; Hold/Continue works. Publish separately in reference fork before extraction. |
| 1 | Clean foundation, setup and PINs | New repository starts without inherited sample people, accounts or content. First-run setup creates household and parent PIN; profiles have name/photo/initial and optional member PIN. Parent-only actions require parent unlock, including when called directly through API. No original portal links or dead settings controls. |
| 2 | Photos end to end | Configure real photo source in Cribbiler settings; test connection, select albums, display real images and retain last usable cached display during interruption. Interval, hold, idle and safe cache limits work on Pi. No fake-success connection state. |
| 3 | Calendar end to end | Local add/edit/delete survives restart; Day/Week/Month and current/next work in house timezone. Configure external calendar read sources; distinguish read-only events from editable local events. Imported calendar events must not silently pretend to write back to a provider. Test all-day/DST/date boundaries. |
| 4 | Tasks and shopping end to end | Create/edit/delete/reassign tasks; completion uses correct person's PIN policy. People images/initials set in admin. Add/rename/remove store lists, add/edit/check/delete items; reload/reboot retains results and list separation. |
| 5 | Messages and voice memos | Typed and multi-color handwritten notes persist; record/stop/play/delete voice memos, show recording status and permission errors, bound recording size/duration and include recordings in backup. Dictation waits for STT; speech playback waits for TTS. Voice memos must work without either. |
| 6 | UI/admin polish and recovery gate | Consistent usable settings for every shipped feature, touch keyboard, clear save/error states, readable light/dark themes, empty/offline states, final 1440p display check. Backup and restore application DB/config/media onto an isolated target; reboot and offline soak on Pi. No beta release claim until core paths pass on the actual device. |

Administration and UI polish run through every row, rather than being left until the end. Ordering is an implementation sequence; all core rows are beta goals. If time becomes constrained, surface the gap explicitly rather than marking partial features complete.

## Configuration decision

Recommended: ordinary administration happens on the device, using the same clean interface from a trusted PC/phone when useful. A versioned JSON representation supports backup, import/export and advanced configuration. JSON is not required for routine use.

- Household: add/remove/reorder people, image or bold initial, parent/member role, set/reset PIN, task PIN policy and lock timeout.
- Photos: source, connection test, albums, interval, idle behavior, task reminder cadence and cache status.
- Calendar: timezone, sources, colors, read-only status and event permissions.
- Tasks/shopping: people, assignments, task definitions and named store lists.
- Messages: retention, recording permission/status and bounded voice memo settings.
- Display: palette, light/dark/auto, font/readability options where useful and reduced motion.
- Recovery: last backup, download/export, restore validation and clear failure status.

Keep service credentials out of downloadable public JSON and logs. Use private local secret storage; export masked connection metadata. Validate import versions and values atomically and back up before replacing settings. PINs are hashed, never stored/exported as plaintext; enforce attempt limits and session expiry. Parent PIN reset needs a deliberate local recovery procedure. No default shared PIN or hidden username/password requirement.

## Separation and reuse

Keep the current fork, branch history, Pi installation and backups intact. New repository is a focused product, not a wholesale copy with hidden menus. Copy approved UI and only required domain code after tracing dependencies. Preserve the license and upstream attribution for reused code. Rename new product/domain/API concepts coherently rather than carrying fantasy terminology into the new core.

| Area | Reuse selectively | Do not import into the core by default |
|---|---|---|
| UI | Cribbiler layout, palettes, touch keyboard, compact month, frame controls | Original portal, map floorplans, duplicate previews and old settings pages |
| Storage | SQLite migration/export patterns, household lists/messages and calendar/task logic where suitable | All inherited migrations, demo seed users, whole legacy database schema |
| Access | Proven PIN checks and server-side authorization patterns | Inherited login accounts and password-based parent portal |
| Photos | Immich adapter, bounded cache and source validation | Broad photo-history extras before real source setup works |
| Runtime | Pi service/kiosk and backup knowledge | Changes to working OS/audio/keyring without a specific need |
| Tests | Meaningful tests of retained behavior | Thousands of tests for removed study/coins/mail/floorplan features |

Suggested small structure: `client/` (wall + settings), `server/core/` (config, storage, sessions, backup), `server/features/{photos,calendar,tasks,shopping,messages}`, `server/adapters/` (external services), `shared/` (validated contracts), `test/`, and `deploy/pi/`. Start with a bootable shell, empty schema and setup; prove one vertical feature at a time. Keep HA, voice pipeline and LLM adapters optional and disabled until deliberately configured.

## Fresh setup and cutover

The user chose a fresh setup after a verified backup. Preserve the old app DB, media and config separately; verify hashes, integrity and an isolated restore before any clearing or replacement. Previously copied snapshot/hash verification is useful but is not an actual restore test. Do not delete/reseed the running Pi database while constructing the new app.

Run the new app separately with its own DB/config/media directory and temporary port. The existing service remains the rollback. New repo begins empty and asks for household/parent PIN. Do not commit real names, PINs, addresses, birthday data or service credentials. Switch the kiosk/service only after device review; retain a short documented rollback.

## Schedule and acceptance

- December 5–6: finish current fixes, establish clean repository and first-run/config/PIN foundation; inventory only required dependencies.
- December 7–8: real photo setup plus local/external calendar; tasks and store lists; daily Pi checks.
- December 9–10: messages/voice memo and settings completion, recovery validation and bug fixes.
- December 11: core acceptance and installation gate; record any remaining limitation explicitly.

This is a proposed working schedule, not a completion guarantee. Reassess after the first real photo/calendar connection. Voice recording must prove microphone permission/capture from the deployed browser origin; do not assume that raw ALSA success alone proves browser recording. If HTTPS or a native local capture bridge is needed, settle that early.

Secondary: HA room/device controls, LLM, STT dictation/TTS, holiday animations. Retain as future candidates: On this day gallery and next-family-birthday countdown. No unrelated study system, household currency, original mail or complex floorplan in the clean baseline.

Current state: calendar/photo corrections implemented in a separate fork branch; clean repository creation and core extraction remain pending. Parent PIN replacement, first-run setup, live photo/calendar connection setup and voice memos are not implemented by the calendar patch.
