# Continue Cribbiler here

Updated December 4, 2026.

## Current review source: Preview 7

Open [design/cribbiler/cribbiler-preview-7.html](design/cribbiler/cribbiler-preview-7.html). Download raw HTML and open in Chrome/Edge; no installation is required. F11 gives full-screen. Previous previews remain unchanged.

Current branch: `codex/cribbiler-preview7-20261204`, based on `030c81d37b643f216c43360dbaf5be04c8a71160` from `codex/cribbiler-preview6-20261204` (PR #4). Earlier dependency chain: kickoff PR #1 → color-themes PR #2 → home-continuation PR #3 → Preview 6 PR #4. All were open/unmerged at the latest inspections. Inspect current refs/PRs before further work; do not assume main has custom changes. Main remains upstream until integration. Preserve other sessions' work; no force-push or data reseeding. Merge and deployment are separate.

## Preview 7 feedback and changes

- An in-page touchscreen keyboard now serves every editable text/number/date/time field, including notes, event/list/member editors and thermostat target inputs. Keyboard moves into the active modal so it is not blocked by dialog top layers. Letter case, digits/symbols, spaces, selection, clear, backspace and Done are included. Structured date/time buffers validate complete YYYY-MM-DD / HH:MM values. Native select menus, sliders and local file selection remain touch controls rather than typing fields. Native/physical touch behavior still needs validation.
- Task pictures/initials represent **people**, never task categories. Household Settings manages display people: add/edit/remove, choose a browser-local picture, set an optional initial override, and reorder with arrows. Without a picture the bold first initial of the name is used. Task editor selects an assignee from those people or Anyone. Task rows and frame reminders use the same identity. Generic sample profiles only; no real roster is embedded.
- Calendar remains Day/Week/Month. Current and next events are bold/highlighted in home/day/week; month date cells also show the status. Event duration is selectable (defaults to 60 minutes for earlier demo events), so current means start <= now < end. If events overlap, the one ending first is the primary current event. Next is the earliest event starting after now and no more than 24 hours ahead, including tomorrow. This state refreshes every 30 seconds and after edits.
- Photo frame adds Current – title and Next – title below weather. Each line is omitted when there is no matching event; no next event beyond 24 hours. Dates/times use the device's local clock; live calendar timezone/all-day/recurrence handling is not implemented here.
- User clarified House should start by room, include 5+ devices, offer quick choices plus room/type expansion, and include media. Room cards now show up to two selected quick controls and View all devices. Weather sidebar has Lights/Fans/Climate/Media/All shortcuts. Expanded browser filters all rooms or one room by device type and provides sample dimmers, fan speeds, thermostat targets, media play/pause/volume/source/mute and other devices. Household Settings opens the same quick-control selection. No real device commands.

## Retain earlier Preview 6 behavior

Brighter Bright Morning, compact bold frame clock above date, six sample weather glyphs, home agenda opens Day calendar, independent named store lists, editable tasks/events, six drawing colors with opaque white paper, and task reminders every N photos are retained. Photo reminder cadence/duration and palette/appearance persist locally. All household content, member pictures/order, device choices/state and edits reset on reload; no synchronization between devices. Existing connection settings remain labeled demonstrations, not live setup or authentication.

Settings access: gear → Quick display settings → Parent settings → Connections / Household / Display. Direct hashes such as `#parent-settings/household` work in the prototype. Production must enforce existing signed-in parent boundaries on both pages and APIs; this standalone walkthrough is explicitly open.

## Product and hardware decisions to retain

- Cribbiler is based on NetworkChuck's The Burrow; retain MIT license/attribution and compatible runtime environment names.
- Multi-person, photo-first kitchen hub; clean modern/warm minimal direction; five labeled Home / Calendar / Tasks & shopping / Messages / House tabs. Do not crowd the home view.
- 27-inch landscape touchscreen, initial 1920×1080 canvas; actual monitor/native resolution still unconfirmed. Large readable text and touch targets. Original fixed white-paper note contrast remains required in every palette/mode.
- Existing Raspberry Pi 5, 8GB is the browser/touch/voice client; user has a 128GB microSD. No Pi installation was requested or performed. Proposed host remains a home server, exact machine/install method unconfirmed.
- Existing HA voice uses HA Cloud STT, connected LLM and Pocket TTS. Inspect and reuse it before integration; do not assume Piper or local Whisper is needed.
- Auto appearance uses the device clock (7 AM–7 PM light). Slideshow night overlay is visual dimming, not monitor backlight control. Ambient-light/sun-based appearance remains future work.
- YouTube/Plex and calling are future possibilities, not current commitments.

## Verification and next work

Preview 7 passed inline JS syntax, 166 unique IDs with valid label/description targets, and 14 isolated jsdom interaction checks. Covered keyboard text/structured entry and invalid dates, settings people/ordering/assignment, photo/initial rendering and stale reads, temporal boundaries/24-hour cutoff, calendar views/CRUD/duration, room/type expansion/quick-control limit, thermostat entry and frame task rotation. Canvas/dialog/timer/file-reading are shimmed. This is not rendered browser or physical-touch validation.

The previous remote browser could not reach the localhost preview and its error-page read was policy-blocked. No repeated browser attempt or bypass was made for this revision. Visual layout, date/time native-picker interaction, touch typing/drawing/swipes, actual local file chooser, mobile keyboard layout and Pi hardware still need review. Production Bun checks were not run; only standalone HTML/docs changed. No live services, application installation or deployment.

See [Preview 7 handoff](docs/handoffs/2026-12-04-preview-7.md). User should review on the intended touchscreen, especially keyboard height/scroll behavior, person picture selection and House expanded controls. Next delivered revision: Preview 8. Before production integration confirm host and real service interfaces, then follow AGENTS.md gates. Save/push a unique handoff before switching computers.
