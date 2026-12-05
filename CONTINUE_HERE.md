# Continue Cribbiler here

## New canonical project: Cribbiler Core

Continue new development in [Cribbiler-Core](https://github.com/kermyb123/Cribbiler-Core), foundation branch `codex/core-foundation-20261205` / [PR #1](https://github.com/kermyb123/Cribbiler-Core/pull/1). This fork remains the reference and working Pi rollback. The user created the new repository and approved fresh household setup after verified recovery. Read the new project's continuation notes and delivery plan before work.

The required work is tracked in [core issues #2–#8](https://github.com/kermyb123/Cribbiler-Core/issues). One custom animated Christmas theme is REQUIRED, superseding earlier notes that deferred all holiday effects. Copilot was successfully assigned [the isolated Christmas mockup](https://github.com/kermyb123/Cribbiler-Core/issues/8); no React integration before visual approval. The new foundation passed local tests/build and Linux CI. PIN enrollment, UI extraction and feature setup are still implementation work. Nothing has been cleared or deployed on the Pi.


## Latest direction: clean Cribbiler core

The user approved a new repository, keeping this fork as reference, and a fresh household after a verified backup and restore test. Use [the core delivery plan](docs/CRIBBILER-CORE-PLAN.md): photos, messages/voice memos, calendar, tasks/shopping, usable settings and UI polish are the beta core; HA and LLM are secondary. PIN-based household/parent access replaces inherited usernames/passwords in the new core. No live data has been reset.

Current fixes are on codex/month-photo-refinements-20261205: approved compact month, added photo intervals, Hold/Continue and removal of legacy-menu escape links. See [the refinement handoff](docs/handoffs/2026-12-05-month-photo-refinements.md). The user has opened the new dashboard on the Pi touchscreen; persistent startup still uses the original route. Earlier statements below describe historical checkpoints.


## December 5: Pi review installed; beta deadline moved forward

Target an installed, usable beta by **Friday, December 11, 2026**, leaving time for stabilization and setup before Christmas. Prioritize Pi touch/startup, persistent core family tools, real service connections, essential home controls and recovery. Optional animations and major cleanup follow the beta.

The user installed application commit `fd715beec6b720f7992914835639c9e1a67e4ff5` on a separate Pi review branch, reported **11 pass, 0 fail**, restarted the backend and confirmed PC access. The [Linux CI run](https://github.com/kermyb123/Cribbiler/actions/runs/47474848355) passed install, typecheck, verify-custom, full tests and build. An application snapshot was copied to the PC and its database SHA-256 matched. No restore test of that actual backup has been performed.

The kiosk still opens original `/panel`; physical review of `/panel/cribbiler` is next. Keep the dedicated browser profile and installed startup intact. The final monitor is **2560 x 1440**, also 16:9; the smaller review screen's resolution remains unknown. See [the latest Pi/display handoff](docs/handoffs/2026-12-05-pi-review-display.md). Older pending-deployment/Linux-check statements below are historical.

## Latest application checkpoint: Preview 7 integration review

Continue from `codex/preview7-integration-20261204`, based on the complete Pi kiosk/profile branch at `5855bc962450790db16e80f450662b1f8894a569`. The React review screen is `/panel/cribbiler`; the running Pi still uses the original `/panel`. Do not change the kiosk URL or reseed its database as part of fetching this branch.

Read [the integration handoff](docs/handoffs/2026-12-04-preview7-integration.md) for implemented features, verification limitations, the remaining HA/voice work and safe Pi review steps. All earlier previews and deployment/audio work are retained. The new household module exports/restores its persistent lists, messages and presentation profiles; it reuses original tasks/PINs, calendar and mapped-device APIs.

The latest user direction is recorded in [the project brief](docs/CRIBBILER.md): demo the dashboard first, then agree a core-feature inventory and remove unused inherited subsystems/tests/dependencies and consolidate Git work. Preserve per-person task PINs, On this day memories and birthday countdowns. Optional holiday/birthday animations are future review items. Aim for a dependable Christmas 2026 beta.

This is a review checkpoint, not a claim that live integrations or deployment are complete. Direct assistant SSH remains blocked. A Linux/Pi verification run and physical touchscreen review remain necessary before switching the kiosk.

## Latest Pi checkpoint: automatic startup confirmed

User confirmed the configured Pi rebooted successfully into the full-screen dashboard without the keyring prompt after applying `codex/pi-kiosk-profile-20261204`. Continue from this branch (stacked above service/kiosk/motion/backup branches), rather than main or the older Preview 7 branch alone. All earlier preview work remains preserved.

- Native backend `cribbiler.service` runs as pi from /home/pi/Cribbiler, survives SSH disconnect and starts at boot.
- labwc startup preserves the system desktop startup and launches Chromium after the local API is ready.
- Dedicated kiosk profile uses the basic password backend with password saving initially off; existing normal Chromium profile/keyring and OS/SSH credentials retained. See [profile handoff](docs/handoffs/2026-12-04-pi-kiosk-profile.md).
- Bun 1.4.5, Chromium 156 on Trixie. Frozen dependencies and initial verify-custom/build passed. Full app suite after the FFmpeg output-cadence fix: **3507 pass, 0 fail**, 478.95 seconds. Both real video-loop regressions and frame ordering passed.
- Selected configuration backup verified on PC. User reports offline SD image created; explicit full-image verification/spare-card restore remains unestablished. NAS/off-site/scheduled app-data backups are still pending.
- Current smaller monitor supports touch. Native resolution, detailed touch workflows, final monitor/readability and behind-screen microphone acoustics still need checking.
- The running production interface is **the original Burrow UI**. Approved Preview 7 remains the Cribbiler design baseline awaiting React/persistent-data/auth integration; automatic startup is not completion of that integration.

See [backend service](docs/handoffs/2026-12-04-pi-backend-service.md), [kiosk startup](docs/handoffs/2026-12-04-pi-kiosk-startup.md), [motion repair](docs/handoffs/2026-12-04-pi-motion-cfr.md) and [Pi runtime/test investigation](docs/handoffs/2026-12-04-pi-install-motion-check.md). User favors practical product progress and proportional testing; avoid repeated full-suite runs for deployment-only edits. Keep future changes on a separate branch and update the actual Pi through Git and reviewed installed-file updates.


Updated December 4, 2026, at the Pi work-to-home transfer.

## Home backup preparation — December 4

A manual Windows helper is now available at [tools/Backup-CribbilerPi.ps1](tools/Backup-CribbilerPi.ps1) on `codex/pi-backup-checkpoint-20261204`, based on Preview 7. See [backup instructions](docs/PI-CONFIG-BACKUPS.md) and [the preparation handoff](docs/handoffs/2026-12-04-pi-config-backup-helper.md).

At home, Git is on the Pi PATH; Bun and Chromium were not found. Home HDMI playback has been confirmed by the user, comfortable at 95% for that monitor. The Windows PC is the temporary backup destination; user created a dedicated Cribbiler-Backups folder. The helper defaults to `D:\\Cribbiler-Backups` and accepts another path/UNC share. No private addresses/credentials are embedded in the helper or public notes.

**Backup status: helper prepared and tested with offline fixtures; no real Pi backup has been run/verified yet.** It prompts for SSH credentials in the user's own Windows terminal because direct SSH from this assistant session is blocked. It collects selected boot/audio files, uses matching SHA-256 hashes and archive-member checks, and marks only successful transfers verified. This is not a full-card image, application/database backup, scheduled job or restore test. NAS/Google Drive and full imaging remain pending. App/prototype/Pi configuration remains unchanged.

## Resume the Pi at home first

Read [the Pi work-to-home handoff](docs/handoffs/2026-12-04-pi-home-transfer.md) before doing anything else. This is a continuation on the **same configured Pi**, not a new installation. User is taking it home and changing networks; discover its new DHCP address locally and reconnect using the existing account. Private addresses/credentials are deliberately omitted from this public repository.

**Selected architecture: the Pi 5 hosts the app/backend/SQLite/cache AND the touchscreen browser/voice satellite.** HA/LLM/Immich stay on existing services. A separate Cribbiler server is not required. Earlier home-server assumptions are superseded.

**Actual Pi checkpoint:** Trixie 64-bit Desktop; Debian 13.8; aarch64; kernel 6.18.65+rpt-rpi-2712. Seeed v1-specific ReSpeaker overlay installed and raw mic recording/playback confirmed good. Keep HDMI as the intended default output for the home/final audio-capable monitor; the HAT jack was temporary. Its headphone volume reset to zero after reboot despite ALSA restore succeeding; manual restore brought sound back. Exact cause and permanent jack-volume fix remain unresolved and deferred. Do not change to a HAT speaker default or disable desktop audio to mask it.

**Next:** home network/SSH → verify HAT capture and actual HDMI playback → recovery checkpoint/NAS backup setup → continue application implementation. No Bun/Cribbiler/voice application installation on the Pi is yet verified. The user accepts **Preview 7 as the beta design baseline**, but it remains a standalone demo, not an integrated production deployment. Use short command blocks; large pastes were difficult.

NAS primary backups + encrypted Google Drive off-site copies + milestone SD images and a spare-card restore test are planned, **not configured or tested**. Preserve the clean behind-screen mounting plan and test acoustics with the actual display later.

## Current review source: Preview 7

Open [design/cribbiler/cribbiler-preview-7.html](design/cribbiler/cribbiler-preview-7.html). Download raw HTML and open in Chrome/Edge; no installation is required. F11 gives full-screen. Previous previews remain unchanged.

Current branch: `codex/cribbiler-preview7-20261204`, based on `030c81d37b643f216c43360dbaf5be04c8a71160` from `codex/cribbiler-preview6-20261204` (PR #4). PR #5 tracks this Preview 7 branch. Dependency chain: kickoff PR #1 → color-themes PR #2 → home-continuation PR #3 → Preview 6 PR #4 → Preview 7 PR #5. All were open/unmerged at the latest inspections. Inspect current refs/PRs before further work; do not assume main has custom changes. Main remains upstream until integration. Preserve other sessions' work; no force-push or data reseeding. Merge and deployment are separate.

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
- Raspberry Pi 5, 8GB with 128GB microSD will host Cribbiler itself and drive the browser/touch/voice functions. Standard Trixie Desktop is now installed; ReSpeaker v1 raw audio works. See the Pi transfer handoff for exact commands, routing, reboot caveat and recovery plan.
- Existing HA voice uses HA Cloud STT, connected LLM and Pocket TTS. Inspect and reuse it before integration; do not assume Piper or local Whisper is needed.
- Auto appearance uses the device clock (7 AM–7 PM light). Slideshow night overlay is visual dimming, not monitor backlight control. Ambient-light/sun-based appearance remains future work.
- YouTube/Plex and calling are future possibilities, not current commitments.

## Verification and next work

Preview 7 passed inline JS syntax, 166 unique IDs with valid label/description targets, and 14 isolated jsdom interaction checks. Covered keyboard text/structured entry and invalid dates, settings people/ordering/assignment, photo/initial rendering and stale reads, temporal boundaries/24-hour cutoff, calendar views/CRUD/duration, room/type expansion/quick-control limit, thermostat entry and frame task rotation. Canvas/dialog/timer/file-reading are shimmed. This is not rendered browser or physical-touch validation.

The previous remote browser could not reach the localhost preview and its error-page read was policy-blocked. No repeated browser attempt or bypass was made for this revision. Visual layout, date/time native-picker interaction, touch typing/drawing/swipes, actual local file chooser, mobile keyboard layout and integrated application/voice behavior on the Pi still need review. Raw HAT audio has since been verified separately. Production Bun checks were not run; only standalone HTML/docs changed. No Cribbiler or voice application installation/deployment or live home integrations have been performed; OS and raw HAT audio setup are recorded in the Pi transfer handoff.

See [Preview 7 handoff](docs/handoffs/2026-12-04-preview-7.md). User should review on the intended touchscreen, especially keyboard height/scroll behavior, person picture selection and House expanded controls. Next delivered revision: Preview 8. Before production integration verify the selected Pi host and inspect real service interfaces, then follow AGENTS.md gates. Save/push a unique handoff before switching computers.
