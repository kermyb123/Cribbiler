# Kitchen hub prototype — December 3, 2026

Open `design/cribbiler/kitchen-hub-v2.html` in a browser. It is one self-contained file with no network dependencies. Its 1920 × 1080 stage scales to fit a browser window; on the final 27-inch screen use native-resolution kiosk/full-screen mode and verify physical touch sizes.

## Explore

- Home emphasizes photos; Calendar, Tasks & shopping, Messages and House have separate labeled tabs.
- Settings at the top right: Day/light, Night/dark or Auto; idle timeout; slide interval; empty-state preview.
- Photo frame enters the slideshow immediately. Touch anywhere or press Enter/Space/Escape to return home.
- Test the idle timeout with the five-second option. Composition/settings dialogs postpone idle takeover.
- Messages: type with the included keyboard or write on the canvas, then post. Notes are browser-session demo state and are lost on reload. New notes do not silently delete older notes; the board can scroll.
- Tasks/shopping: check off demo items; add a shopping item with the keyboard.
- House: room switches demonstrate state labels; they do not operate devices.
- Try photos selects browser-local images without uploading them. Default landscapes are illustrative artwork, not Immich photos.
- Touch swipes navigate between pages when started outside controls. Keep labeled tabs available so gestures are optional.

## Validation

Passed: HTML nesting/unique IDs and JS syntax; browser rendering of day and night home layouts; navigation to Calendar, Lists, Messages and House; on-screen keyboard posting; canvas drag/posting; task completion; manual slideshow entry/exit; five-second idle entry; slideshow focus isolation; 1920 × 1080 stage with no stage overflow on inspected Home and Calendar screens. Browser error log was empty after final checks.
Not verified: real touch swipes, local file-picker photo selection, real Pi/27-inch hardware, monitor backlight, live HA/Immich/calendar/voice, or production Bun application checks. Drawing was exercised with pointer dragging; multi-touch/palm behavior remains untested.
This is a standalone concept, not a production implementation or deployment.

## Handoff

Continuation of the kickoff task on `codex/cribbiler-kickoff-20261203`, PR #1. Base was `500786f28a5ddca65aa3eb9b95f1e401bdcf8593`; no other open PRs were found before work.
Files changed: new v2 prototype, project brief, this handoff, README preview link.
Next: get feedback on layout, colors and navigation, then port approved screens into React on a new task branch; run repository-required application checks there.
The user works in separate work/home GPT sessions. Read current PRs and handoffs before further writes; GitHub is the shared project state.
