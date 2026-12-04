# Continue Cribbiler here

Updated December 4, 2026.

## Current review source: Preview 6

Open [design/cribbiler/cribbiler-preview-6.html](design/cribbiler/cribbiler-preview-6.html). It is a self-contained HTML prototype: download the raw file and open in Chrome/Edge; no installation is required. Press F11 for full-screen.

Current branch: `codex/cribbiler-preview6-20261204`, based on `20144c8e56b0bfb6f8e274a5103a1d3871d52d66` from `codex/cribbiler-home-continuation-20261203`. The custom app work is still unmerged. Main remains the original upstream interface.

| Work | Branch | Status inspected December 4 |
| --- | --- | --- |
| Kickoff / early concepts, PR #1 | codex/cribbiler-kickoff-20261203 | Open, targets main |
| Palettes / Preview 3, PR #2 | codex/cribbiler-color-themes-20261203 | Open, targets kickoff |
| Parent Settings / Previews 4–5, PR #3 | codex/cribbiler-home-continuation-20261203 | Open, targets color-themes |
| Everyday tools / Preview 6 | codex/cribbiler-preview6-20261204 | Builds on current PR #3 head |

Inspect current refs/PRs before further edits. Preserve all other sessions' work. Use a separate task branch; no force pushes. When integrating, respect the dependency order and inspect each retargeted diff. Merging is separate from deployment.

## Latest requested changes and implemented demo behavior

- Keep the home dashboard's overall layout. Today-at-a-glance entries now open the complete Day calendar; edits update its agenda.
- Bright Morning is brighter: near-white/cream light surfaces, orange accent, lifted warm dark surfaces. Evergreen, Cool Blue and Sunset retain their palettes.
- Photo-frame clock is a compact bold 36px block above its date. Daily high/low is followed by a weather glyph: rain, sun, cloud, partly cloudy, snow or sleet/ice. Quick Settings can demonstrate each sample condition; no live weather is configured.
- Calendar has Day, seven-day Week and six-row Month views; previous/next/today navigation; demo event add/edit/remove (with confirmation) and empty states.
- Tasks support add/edit/remove, completion and selectable personal/task icons instead of role labels. Shopping supports independent named store lists, add/rename/delete lists and add/edit/remove/check items. Keep at least one list.
- Frame shows pending tasks after a selectable 3/5/10/20 photos or Never; reminder duration 8/12/20/30 seconds. Settings are mirrored in Quick and Parent Display and saved only in this browser. Touch/click/keyboard still exits the entire frame; task cards resume the photos automatically.
- Handwriting offers black, red, blue, green, orange and purple. Editors and posted notes keep white paper, and drawings export with opaque white backing.
- House has a horizontally swipeable/scrollable room or device card strip with arrow alternatives. Weather uses about 20% of the area; device/room area about 80%. Sample switches share state between room/device views.
- Corrected inherited Parent Settings selector errors that previously interrupted its initialization. Previews 3–5 are preserved unchanged; use Preview 6 for continuation.

See [the complete Preview 6 handoff](docs/handoffs/2026-12-04-preview-6.md).

## Settings access and persistence

Top-right gear → Quick display settings → Parent settings (Connections / Household / Display). Direct prototype addresses such as `#parent-settings/display` also work. The parent view has responsive phone/desktop CSS. This walkthrough has no authentication; the installed app must enforce signed-in parent access on server routes and client pages.

Connection setup/tests remain explicit simulations using sample details. No HA/Immich/Google/voice connection, OAuth, microphone access or credentials. Parent Household visibility choices remain examples and do not filter real data.

Calendar, notes, tasks, stores, checked items and device states are browser-session-only and reset on reload. Only palette/appearance and new task-reminder cadence/duration preferences persist locally; nothing synchronizes between computers. Other slideshow timing still resets on reload. Sample data is not written to the production database.

## Product and hardware decisions to retain

- Cribbiler is based on NetworkChuck's The Burrow; retain MIT license/attribution and compatible runtime environment names.
- Multi-person, photo-first kitchen hub; clean modern/warm minimal direction; five labeled Home / Calendar / Tasks & shopping / Messages / House tabs. Do not crowd the home view.
- 27-inch landscape touchscreen, initial 1920×1080 canvas; actual monitor/native resolution still unconfirmed. Large readable text and touch targets. Original fixed white-paper note contrast remains required in every palette/mode.
- Existing Raspberry Pi 5, 8GB is the browser/touch/voice client; user has a 128GB microSD. No Pi installation was requested or performed. Proposed host remains a home server, exact machine/install method unconfirmed.
- Existing HA voice uses HA Cloud STT, connected LLM and Pocket TTS. Inspect and reuse it before integration; do not assume Piper or local Whisper is needed.
- Auto appearance uses the device clock (7 AM–7 PM light). Slideshow night overlay is visual dimming, not monitor backlight control. Ambient-light/sun-based appearance remains future work.
- YouTube/Plex and calling are future possibilities, not current commitments.

## Verification and next work

Preview 6 passed inline JS syntax, unique-ID/label checks and 14 local DOM interaction checks covering navigation, event CRUD, month/year boundaries, independent store CRUD, task icons/completion, ink selection, six glyphs, room/device state, exact photo-reminder cadence/resume/Never, empty states, parent display synchronization and all palette/mode selections. These were isolated jsdom checks with canvas/dialog/timing shims, not real browser rendering or touch tests.

Browser preview was attempted but its browser could not reach the local server; the subsequent error-page read was blocked by browser policy. No workaround was attempted. Visual layout/geometry, actual pointer drawing, real touch swipe behavior, Pi hardware, phone rendering, native file chooser and live integrations remain untested. Production Bun gates were not run because no production code or database changed.

Next: user reviews Preview 6, especially brightness, compact photo overlay, calendar views, named lists, reminder timing and House card arrangement. Deliver further visual revisions under a distinct Preview 7 filename with a visible version. Before production implementation, confirm the layout, installation host and real service interfaces, then follow AGENTS.md gates. Save/push a uniquely named handoff before switching computers.
