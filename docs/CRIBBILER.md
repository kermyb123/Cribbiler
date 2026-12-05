# Cribbiler project brief

## December 5 scope decision — supersedes older cleanup timing

Build a new focused Cribbiler repository and keep this Burrow fork as reference. User chose fresh household setup after a verified backup/restore, PINs instead of inherited username/password accounts, and practical on-device administration plus UI polish. Photos, calendar, tasks/shopping and typed/drawn/voice messages are primary; HA and LLM are secondary. See [core plan](CRIBBILER-CORE-PLAN.md) and [current fixes](handoffs/2026-12-05-month-photo-refinements.md). No live data/accounts have been cleared. New-core creation and these replacement setup/auth flows remain implementation work.


## Planned cleanup after the designed dashboard is integrated

First deliver the approved dashboard with persistent data, parent access controls and the existing Pi setup preserved. Then restate the core product: Home/photo frame, Day/Week/Month calendar, people-assigned tasks, named shopping lists, typed/drawn messages, room-first home/media controls, voice, parent/display settings and recovery. Review inherited capabilities with the user before retiring them. Remove obsolete code, screens, tests and dependencies together, consolidate superseded previews/docs and simplify the stacked branch/PR chain after integration. Retain useful Git history, upstream attribution and verified recovery points. Do not delete features or restructure the repository during the dashboard port.

## Remember for the next product review — December 4

Target an installed, usable household beta by Friday, December 11, 2026 (user moved the deadline forward on December 5). Leave time to stabilize and finish setup before Christmas. User wants to consider these after demoing the integrated dashboard: retain per-person PINs for task check-off; an explicit On this day photo view restricted to the same calendar day in past years; countdowns to the next important family birthdays; and optional animated themes for Christmas, New Year, Easter, July 4, Halloween, Thanksgiving and birthdays. Preserve the inherited PIN/photo-history/birthday-countdown capabilities during cleanup. Seasonal animations should be opt-in, respect reduced-motion preferences and be measured on the Pi. These theme requests are recorded future work, not claims of implemented themes or authorization to guess real birthdays/household data. Prioritize touch/startup, persistent core family tools, real service connections, essential home controls and recovery for the beta; optional animations and major cleanup follow the beta.

## Current integration review

`codex/preview7-integration-20261204` adds the React review route `/panel/cribbiler`, persistent store lists/messages/household presentation profiles and parent settings, using the existing calendar, task PIN and mapped-device APIs. On December 5 the user installed the review on the Pi, reported 11 feature tests passing and confirmed PC access after configuring the trusted-network allowance. Original `/panel`, previews, data and installed Pi startup are retained; the kiosk still launches the original route. HA discovery/advanced device controls, external service pairing and voice pairing are still work ahead. See the [integration handoff](handoffs/2026-12-04-preview7-integration.md) and [Pi review/display checkpoint](handoffs/2026-12-05-pi-review-display.md); older prototype-only status below is historical.

Cribbiler is a personal family dashboard based on [The Burrow](https://github.com/theNetworkChuck/the-burrow). Retain the useful functionality while replacing the original graphics, theme, terminology, and layout. Preserve upstream license and attribution.

## Confirmed decisions - updated December 5, 2026

- Final 27-inch landscape touch monitor: native resolution confirmed as 2560 x 1440 (16:9). The 1920 x 1080 logical design canvas remains; its existing fit-to-viewport scale is 4/3 at a 2560 x 1440 CSS viewport. Actual monitor model, desktop/browser scaling, refresh rate and physical touch/readability remain to be checked. The current smaller review display also supports touch; its native resolution is unconfirmed.
- Existing Raspberry Pi 5 with 8GB RAM and a 128GB microSD will host the Cribbiler backend, SQLite database and cache, as well as the browser/touch/voice satellite. A separate application server is optional and is not the selected plan.
- Standard Raspberry Pi OS 64-bit Desktop / Trixie is installed. User confirmed aarch64 and kernel 6.18.65+rpt-rpi-2712. ReSpeaker 2-Mic HAT v1.0 direct ALSA recording/playback works with Seeed's v1-specific overlay.
- HDMI is the intended default playback output for the audio-capable home/final monitor; HAT jack playback was a temporary workbench test. Microphone input is the HAT. Headphone-jack volume reset after reboot is unresolved/deferred; manual ALSA restore works.
- User is moving the same Pi from work to home. Reconnect using its newly assigned home address; do not reflash. See docs/handoffs/2026-12-04-pi-home-transfer.md.
- Home Assistant Cloud currently supplies speech-to-text.
- Pocket TTS already runs on the Home Assistant server.
- An existing LLM is connected for general requests. Its exact integration/pipeline configuration has not been inspected.
- Reuse the existing HA voice pipeline; local STT is an optional future investigation.
- Work occurs in separate GPT sessions at work and home. GitHub is the shared source of project state; chats do not automatically synchronize their complete context.

## Design status

Clean modern styling with warm minimalist colors; explicit day/light and night/dark modes. UI references supplied December 3 favor clear card headers, readable status and weather, and large controls. Borrow their clarity without their dense all-in-one layouts.
The user accepted `design/cribbiler/cribbiler-preview-7.html` as the beta design baseline. It is still a standalone prototype; the React production interface has not been ported or deployed. Preview 3 remains the earlier user-confirmed white-paper note fix. Earlier `home-draft.html` and `kitchen-hub-v2.html` are older iterations. Latest review is Preview 7 on `codex/cribbiler-preview7-20261204`; continue from that file while retaining Preview 3 as the earlier confirmed visual baseline. Read root `CONTINUE_HERE.md` for branch/PR status and the full work-to-home handoff.
Primary use is an Immich photo display in the kitchen, shared by multiple household members. Core features: HA controls, calendar, tasks, shopping lists, voice, household information, and typed/finger-written messages.
Navigation uses five labeled tabs; horizontal touch swipes are an additional path. Keep controls at least 64 × 64 CSS pixels at the 1920 × 1080 canvas, with 20px or larger body text. Prefer separate pages over crowding the home view.
Idle behavior: full-screen photo slideshow, touch to return to the home page; adjustable idle and slide intervals. Suspend idle takeover while composing or using dialogs.
Prototype supports light/dark/clock-based auto, demo list completion, browser-session typed and drawn notes, and optional local image selection (not uploaded). No live devices, calendars, microphone, Immich, or voice endpoints are connected.
Auto appearance currently uses device-local time (7 AM–7 PM light), and dark slideshow uses a visual dimming overlay. HA sun/ambient light integration and monitor backlight control are future implementation work; neither is claimed to be implemented.
Media (YouTube/Plex) and video/voice calling remain later possibilities. Preserve existing modules until the user chooses removals.
The user liked the clean prototype. Retain its current light/dark palette as Evergreen (default), and offer Cool Blue, Bright Morning and Sunset. Color theme is independent of Light/Dark/Auto appearance; all four palettes need matching light and dark variants. Keep layout and controls stable across palettes. The new selectors are implemented in the standalone prototype; production React integration remains pending.

## Next decisions

1. Reconnect the existing Pi to the home network; verify SSH, HAT capture and actual HDMI speaker playback.
2. Establish a recovery checkpoint and configure/test the agreed NAS/off-site backup plan.
3. Confirm native/service installation details and inspect installed tools; selected host is the Pi 5 itself.
4. Implement the approved Preview 7 interface in React with persistent data and parent authentication; follow AGENTS.md gates.
5. Connect Immich, HA weather/devices and calendar individually; inspect/reuse existing Assist for voice. Validate the final monitor, touch and behind-screen acoustics.

## Scope boundaries

Do not commit credentials, tokens, real family rosters, calendars, photos, voice recordings, database files, or private network configuration.
Keep runtime environment names such as BURROW_HASS_URL compatible until a deliberate migration is implemented.
Do not reseed a real database or modify HA services as part of a visual change.

## Latest direction

Preview 7 is the accepted beta design baseline. The Pi OS and raw ReSpeaker audio setup have started; user is bringing the device home and continuing on another computer. Preserve current work and continue toward a Pi-hosted working app, not a separate-server requirement. Read the Pi transfer handoff before further setup.

## Color-theme prototype

Theme choices and appearance are stored locally in this browser under `cribbiler.display.v1`, with a guarded fallback to Evergreen + Auto if storage is unavailable or invalid. Only display preferences are persisted; this does not synchronize settings between devices. Production preference scope (per wall/device versus per account) remains to be decided.

Bright Morning refinement: replace its green/teal primary accent with warm orange (day) and apricot (night), with cream and warm charcoal surfaces. Preserve Evergreen as the original green palette. Semantic event/status colors remain distinguishable; photographs are not tinted.

Note readability: handwritten and typed note editors/cards use white paper and dark ink in all palettes and modes. Saved drawings must include an opaque white backing so strokes cannot disappear when the appearance changes. Keep other screen surfaces themed.


## Parent Settings direction — Preview 4

The user agreed to one parent Settings area with Connections, Household and Display, plus quick display controls on the kitchen screen. The gear opens quick controls and a Parent settings entry. The installed app should also expose a direct parent settings page from phones/computers and enforce existing parent authentication on both pages and APIs. Prototype access is openly labeled and is not a security implementation.

Latest review source: `design/cribbiler/cribbiler-preview-4.html`, derived from unchanged Preview 3 on `codex/cribbiler-home-continuation-20261203`. Preview 3 remains the last user-confirmed visual baseline. Parent Settings has responsive phone/desktop CSS, sample service setup and simulated test outcomes, sample household visibility choices, and synchronized display controls. Real album discovery, credentials, Google authorization, HA entity discovery, voice pairing and authentication remain production work. Do not assume the underlying integrations are wired to the new screen.

Only palette/appearance persist. Connection samples, household choices and timing controls reset on reload; household choices do not alter wall content. No service calls, microphone access or secrets are used. Preview 4 passed static checks but local browser navigation was blocked by browser policy, so visual/interactive validation remains pending.


## Photo frame refinement — Preview 5

Latest review source is `design/cribbiler/cribbiler-preview-5.html`, derived from Preview 4. Requested clock/date reduction is 30% (105 → 73.5px clock; 27 → 18.9px date). Photo-frame daily high/low is below the date, currently explicitly labeled sample weather (36°F / 24°F), pending live HA weather. The touch hint is 50% smaller in text/padding and 40% more transparent (opacity 0.6); full-frame touch/click behavior remains. Prior previews, notes, palettes and Parent Settings are retained. Static checks pass; browser appearance and physical touch remain unverified.


## Everyday tools — Preview 6, December 4

Latest source: `design/cribbiler/cribbiler-preview-6.html`. The user likes the general home layout; preserve it. New requested prototype features: brighter Bright Morning; smaller bold photo-frame clock above date and six weather condition icons after high/low; glance items open Day calendar; Day/Week/Month calendar with editable events; task icon selection and editing; independently named store shopping lists; pending-task cards after a selectable number of photos; six handwriting colors; swipeable room/device cards with an approximately 80/20 controls/weather split.

These now work against browser-session demo data. Reminder cadence/duration joins palette/appearance in local preference persistence, but content still resets on reload. No production app wiring, authentication, live services, data reseeding or Pi setup. All earlier preview files remain unchanged.

Fourteen isolated DOM interaction checks passed, including calendar/list CRUD, boundary/empty cases, frame cadence, Settings synchronization and palette selections; syntax and HTML ID/label checks passed. They used jsdom with canvas/dialog/timing shims and do not verify browser geometry or physical touch. Browser access failed in this environment. Review Preview 6 visually before porting to React. See `docs/handoffs/2026-12-04-preview-6.md`.


## Touchscreen and household feedback — Preview 7

Current source: `design/cribbiler/cribbiler-preview-7.html`. User requires an on-screen keyboard for editable fields. A shared in-page keyboard now handles text, numbers, date and time, inside the active modal or parent view; selects/sliders/file selection use their native touch controls. Physical/native touch behavior needs review.

Task avatars represent people only. Parent Settings → Household manages display names, browser-local pictures, bold initial fallback/optional override and ordering. Assignments select those people or Anyone. Sample profiles are generic and session-only; display identities do not create login accounts. No real family images/data are committed.

Current/next calendar items are highlighted and shown below frame weather. Events have a selectable duration, defaulting to one hour for existing demo data. Current is start-inclusive/end-exclusive; next is the earliest future start within 24 hours. Missing entries produce no frame line. If current events overlap, primary current is the one ending first. Local-clock preview logic refreshes every 30 seconds; live calendar timezone/all-day/recurrence semantics remain production work.

House is room-first. Each room has two configurable quick controls and an expanded all-device view. Compact sidebar shortcuts filter devices by type across rooms; expanded controls demonstrate dimmers, fans, thermostats, media and other devices, including rooms with 5+ devices. No real HA commands or mappings.

Fourteen local DOM checks and source/HTML validation pass; no rendered browser/Pi/physical-touch audit. Earlier versions remain intact. User should review keyboard geometry, profile setup and House hierarchy before production wiring. See `docs/handoffs/2026-12-04-preview-7.md`.


## Performance, recovery and mounting — December 4

Start with the working standard Trixie Desktop image, then measure responsiveness and trim unnecessary applications/startup services without breaking touch/browser/audio support. User wants smooth/fast operation and a clean monitor face. Pi/HAT will mount behind the screen; discreet mic openings/edge placement and possible separate positioning are proposals requiring real acoustic testing. No enclosure or far-field/echo/fan-noise measurements are complete.

Home NAS is the planned daily backup destination; encrypted Google Drive copies provide off-site recovery, with milestone offline SD images and a restore test on a spare card. These are requirements/plans only: no backup automation, NAS/Drive configuration, image or restore validation exists yet. Keep private credentials/data/recordings out of Git. Full Pi transfer details are in `docs/handoffs/2026-12-04-pi-home-transfer.md`.
