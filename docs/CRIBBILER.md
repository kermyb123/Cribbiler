# Cribbiler project brief

Cribbiler is a personal family dashboard based on [The Burrow](https://github.com/theNetworkChuck/the-burrow). Retain the useful functionality while replacing the original graphics, theme, terminology, and layout. Preserve upstream license and attribution.

## Confirmed decisions — December 3, 2026

- 27-inch landscape touch monitor. 1920 × 1080 is the initial design canvas; actual monitor model and native resolution remain unconfirmed.
- Existing Raspberry Pi 5 with 8GB RAM will drive the browser, touch, microphone, speakers, and voice satellite.
- Plan to host the Cribbiler application on a home server. Exact host and installation method remain to be confirmed.
- Home Assistant Cloud currently supplies speech-to-text.
- Pocket TTS already runs on the Home Assistant server.
- An existing LLM is connected for general requests. Its exact integration/pipeline configuration has not been inspected.
- Reuse the existing HA voice pipeline; local STT is an optional future investigation.
- Work occurs in separate GPT sessions at work and home. GitHub is the shared source of project state; chats do not automatically synchronize their complete context.

## Design status

Clean modern styling with warm minimalist colors; explicit day/light and night/dark modes. UI references supplied December 3 favor clear card headers, readable status and weather, and large controls. Borrow their clarity without their dense all-in-one layouts.
The current user-confirmed standalone prototype is `design/cribbiler/cribbiler-preview-3.html`. The user confirmed its note-contrast fix with "That worked." Earlier `home-draft.html` and `kitchen-hub-v2.html` are older iterations; start further fine-tuning from Preview 3. Read root `CONTINUE_HERE.md` for branch/PR status and the full work-to-home handoff.
Primary use is an Immich photo display in the kitchen, shared by multiple household members. Core features: HA controls, calendar, tasks, shopping lists, voice, household information, and typed/finger-written messages.
Navigation uses five labeled tabs; horizontal touch swipes are an additional path. Keep controls at least 64 × 64 CSS pixels at the 1920 × 1080 canvas, with 20px or larger body text. Prefer separate pages over crowding the home view.
Idle behavior: full-screen photo slideshow, touch to return to the home page; adjustable idle and slide intervals. Suspend idle takeover while composing or using dialogs.
Prototype supports light/dark/clock-based auto, demo list completion, browser-session typed and drawn notes, and optional local image selection (not uploaded). No live devices, calendars, microphone, Immich, or voice endpoints are connected.
Auto appearance currently uses device-local time (7 AM–7 PM light), and dark slideshow uses a visual dimming overlay. HA sun/ambient light integration and monitor backlight control are future implementation work; neither is claimed to be implemented.
Media (YouTube/Plex) and video/voice calling remain later possibilities. Preserve existing modules until the user chooses removals.
The user liked the clean prototype. Retain its current light/dark palette as Evergreen (default), and offer Cool Blue, Bright Morning and Sunset. Color theme is independent of Light/Dark/Auto appearance; all four palettes need matching light and dark variants. Keep layout and controls stable across palettes. The new selectors are implemented in the standalone prototype; production React integration remains pending.

## Next decisions

1. Review the home prototype: hierarchy, palette, cards, and navigation.
2. Confirm screen dimensions and main-screen priorities.
3. Confirm app host and installation method.
4. Inspect the existing HA Assist pipeline and selected microphone/speaker hardware.
5. Implement the approved interface in React, then validate touch and voice on the Pi.

## Scope boundaries

Do not commit credentials, tokens, real family rosters, calendars, photos, voice recordings, database files, or private network configuration.
Keep runtime environment names such as BURROW_HASS_URL compatible until a deliberate migration is implemented.
Do not reseed a real database or modify HA services as part of a visual change.

## Latest direction

UI references have arrived, along with confirmed 27-inch size, day/night, touch-friendly navigation and idle slideshow requirements. Review the updated kitchen-hub prototype before wiring production React.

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
