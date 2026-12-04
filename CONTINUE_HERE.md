# Continue Cribbiler here

Updated December 3, 2026, after the home-session parent Settings prototype.

## Important: choose the right branch

The custom work is **not yet on main**. At this handoff:

| PR | Branch | Targets | Contents |
| --- | --- | --- | --- |
| [#1](https://github.com/kermyb123/Cribbiler/pull/1) | codex/cribbiler-kickoff-20261203 | main | Project/collaboration notes and first kitchen hub prototypes |
| [#2](https://github.com/kermyb123/Cribbiler/pull/2) | codex/cribbiler-color-themes-20261203 | kickoff branch | Four palettes, orange Bright Morning refinement, note contrast fix, Preview 3 and this handoff |

Read this file from **codex/cribbiler-color-themes-20261203** and fetch the current branch head. Inspect both PRs again; their status may have changed since this note.
Reading only main will show the upstream app and miss our work. PR #2 contains PR #1's work by ancestry.
When integration is appropriate, integrate kickoff first, then retarget #2 to main and inspect the resulting diff. Merging does not deploy anything.

## Latest review preview: Preview 5

[design/cribbiler/cribbiler-preview-5.html](design/cribbiler/cribbiler-preview-5.html) continues Preview 4 with the requested photo-frame refinement: time and date at 70% of their prior font size, a clearly labeled sample daily high/low, and a touch hint at half its prior font/padding size and 60% opacity. The whole frame remains the return-to-home target. Real daily temperatures require Home Assistant weather integration; none is configured. Prior previews remain unchanged.

JavaScript syntax and static size/opacity/ID/handler checks passed. No browser visual or physical touch validation completed; the earlier local-file browser restriction still applies. See [the photo-frame handoff](docs/handoffs/2026-12-03-photo-frame-preview-5.md). Next delivered revision should be Preview 6.

## Parent Settings baseline: Preview 4

[design/cribbiler/cribbiler-preview-4.html](design/cribbiler/cribbiler-preview-4.html) adds the agreed unified parent Settings concept on `codex/cribbiler-home-continuation-20261203`, based on color-themes commit `f379bfd37a56e735d4c077aa680f2050d7606d6d`. Preview 3 remains the last user-confirmed visual baseline and is unchanged. Continue Settings iteration from Preview 4; do not treat its layout as user-approved yet.

Access: top-right gear opens Quick display settings; Parent settings opens Connections, Household and Display. The same file supports a direct `#parent-settings/connections` address and responsive parent layout. Production will require a signed-in parent; this standalone prototype is explicitly open and has no authentication.

Connections demonstrate sample setup and success/unavailable/access-denied test outcomes for HA, Immich, Google Calendar and existing HA voice. Tests are simulations with no network calls or credentials. Household choices are session-only and do not change the wall data. Display settings update the preview; only palette/appearance persist in this browser. Settings suspend idle slideshow entry. No live integrations or production changes.

Validation: JavaScript syntax, unique IDs, label references, network-dependency scan and parent idle guard passed. Preview 3 source compared unchanged. Browser policy blocked opening the local HTML file; Preview 4 has not been visually or interactively browser-tested. Phone/touch and production verification also remain unrun. See [the Settings handoff](docs/handoffs/2026-12-03-parent-settings-preview-4.md).

## Last user-confirmed working preview

**Current source: [design/cribbiler/cribbiler-preview-3.html](design/cribbiler/cribbiler-preview-3.html).**

The user downloaded Preview 3, tested the note contrast fix, and replied **"That worked."** He also liked the overall clean visual direction.
The Messages page shows **"Preview 3 · White-paper notes"**. This is the latest user-confirmed preview.
Older home-draft.html and kitchen-hub-v2.html are earlier iterations; do not use them as the starting point for further fine-tuning.
This is still a standalone browser prototype. The production Bun/React app retains the original Burrow UI.

## Confirmed product and design decisions

- Name: Cribbiler, based on NetworkChuck's The Burrow; retain MIT attribution.
- Multi-person kitchen home hub, clean modern + warm minimalist style.
- 27-inch landscape touch monitor. Prototype canvas 1920 × 1080; actual monitor model/native resolution not yet confirmed.
- Photos from the user's existing Immich server are the primary idle display.
- Full-screen slideshow after inactivity; touch anywhere returns to the home screen. Adjustable idle and slide intervals; no idle takeover while composing a note or using a dialog.
- Five labeled tabs: Home, Calendar, Tasks & shopping, Messages, House. Optional horizontal swipes complement tabs. Avoid a cluttered all-in-one screen.
- Large readable text and generous touch targets. Design targets are at least 64 × 64px for touch targets and 20px for body text at the native canvas.
- Typed notes use an on-screen keyboard; handwritten notes use a finger/pointer canvas.
- Both note types use **white paper and dark ink**, including posted cards and editors, across all palettes/modes. Drawings must export with an opaque white background, not a transparent background behind dark strokes.
- Four independent color choices: Evergreen (original/default), Cool Blue, Bright Morning, Sunset. Each has Light/Dark variants; separate Appearance selector offers Light, Dark, Auto.
- Bright Morning's primary accent is orange during day and apricot at night, not Evergreen-like green. Its light surfaces are cream; dark surfaces warm charcoal.
- Theme changes must not tint Immich photos or shift layout.
- Media from YouTube/Plex and voice/video calling are future possibilities, not implemented commitments.

## Hardware and integrations

- Existing Raspberry Pi 5, 8GB: wall browser, video/touch, microphone/speaker and voice satellite.
- Plan: host Cribbiler on a home server; exact host/install method unconfirmed.
- Existing HA voice setup: Home Assistant Cloud STT, Pocket TTS on HA server, connected LLM for general requests. Reuse it; do not replace with Piper or assume local Whisper is needed.
- Inspect the actual Assist pipeline before integration. No HA credentials, endpoints, family records or Immich access have been configured in this work.

## What currently works versus what remains

Prototype: page navigation, manual light/dark/clock-based Auto, browser-local display preference persistence, demo task completion and shopping additions, typed and finger-drawn notes, manual and idle slideshow, optional browser-local image chooser.
Default photo backgrounds are demo illustrations. Sample calendar, weather, lights and family labels are fake. Voice button explains the intended integration and does not activate the microphone.
Notes, shopping changes and checked items are browser-session-only; reload loses them. Only palette and appearance persist locally. Moving to another computer does not transfer browser preferences or demo messages.
Auto currently uses the device-local clock (7 AM–7 PM = light). Ambient-light/sun-state integration and actual monitor-backlight control are not implemented. A dark slideshow overlay is only visual dimming.
No application deployment or live HA/Immich/calendar/voice connection was performed.

## Validation and limitations

Browser checked all eight palette/mode combinations and selected states, theme preference restoration after reload, 1920 × 1080 stage bounds, keyboard note posting, pointer drawing/posting, task completion, manual slideshow and five-second idle entry, slideshow focus isolation.
Selected palette text contrast checks passed at 4.5:1 or better. Note surfaces/text were verified across all eight combinations; opaque drawing export was added. The user confirmed the final Preview 3 note fix.
Physical Pi/touchscreen, real touch swipes, palm/multi-touch behavior, local file-picker selection and live integrations remain untested. This is not a full accessibility audit.
Production Bun checks were not run because the source changes are standalone prototypes/docs and the work environment had no Bun. Follow AGENTS.md gates when implementing production React changes.

## How the home GPT should continue

1. Read AGENTS.md, docs/CRIBBILER.md, docs/COLLABORATION.md and relevant docs/handoffs/ on the current branch. Inspect open PRs/current commits.
2. Start further visual fine-tuning from **cribbiler-preview-3.html**. Do not rebuild the look from upstream.
3. Use a new task branch based on the latest color-themes branch (or main after it has actually integrated). Preserve other sessions' work; do not force-push or overwrite remote changes.
4. Make the next delivered preview a distinct filename/version (next: Preview 6), with visible version identification. Update this entry point and the project brief to the new canonical preview.
5. Keep changes reviewable. The user is not experienced with Git; manage routine branch/PR work and explain outcomes simply.
6. Continue visual iteration with the user. Before connecting services, confirm installation host and inspect available HA/Immich/calendar interfaces. Do not reseed real data or publish credentials.
7. Commit/push checkpoints and a uniquely named handoff before switching computers.

## Testing without installing anything

Open the current preview file on GitHub, choose **Download raw file**, then open the downloaded HTML in Chrome/Edge. F11 gives full-screen. No server is needed for the self-contained preview.
A browser/localhost tab created at work is not a shared deployment; use the GitHub source on the home machine.
