# Cribbiler project brief

Cribbiler is a personal family dashboard based on [The Burrow](https://github.com/theNetworkChuck/the-burrow). Retain the useful functionality while replacing the original graphics, theme, terminology, and layout. Preserve upstream license and attribution.

## Confirmed decisions — December 3, 2026

- Landscape wall touchscreen; 1920 × 1080 is the initial design canvas. Actual monitor model, physical size, and resolution are not yet confirmed.
- Existing Raspberry Pi 5 with 8GB RAM will drive the browser, touch, microphone, speakers, and voice satellite.
- Plan to host the Cribbiler application on a home server. Exact host and installation method remain to be confirmed.
- Home Assistant Cloud currently supplies speech-to-text.
- Pocket TTS already runs on the Home Assistant server.
- An existing LLM is connected for general requests. Its exact integration/pipeline configuration has not been inspected.
- Reuse the existing HA voice pipeline; local STT is an optional future investigation.
- Work occurs in separate GPT sessions at work and home. GitHub is the shared source of project state; chats do not automatically synchronize their complete context.

## Design status

The original visual design is not the desired direction. The user selected a combination of clean modern and warm minimalist styling. No specific replacement layout has been approved.
The first standalone prototype is at `design/cribbiler/home-draft.html`. It offers modern light, dark, and warm palettes, and populated/empty example states. It does not operate devices, save chores, or invoke voice.
Primary use: an Immich photo display in the kitchen, shared by multiple household members. Core functions: Home Assistant control, calendar, tasks, shopping lists, voice, household information, and a message board supporting both an on-screen keyboard and finger handwriting. The prototype prioritizes a large photo area with adjacent information cards; its message input and integration buttons are placeholders, not implemented features. YouTube/Plex playback and video/voice calling are possible later features requiring separate feasibility work, not current commitments.
Retain other existing modules until the user chooses what to display or remove.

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

The user is gathering UI reference designs. Hold further visual design and production interface changes until those references arrive. The standalone draft is exploratory, not an approved direction.
