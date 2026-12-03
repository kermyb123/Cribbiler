# Color themes — December 3, 2026

- Branch: codex/cribbiler-color-themes-20261203.
- Base: 9d07712c733064a9bc03d29a73907a90de1b9d63 on codex/cribbiler-kickoff-20261203 (PR #1).
- Deliberately builds on the kickoff prototype. A separate branch prevents concurrent work/home sessions from sharing a working branch. Inspect current PRs before integrating; merge kickoff first, then retarget this PR to main.
- User approved adding color choices while retaining the current palette as Evergreen.
- Changes: design/cribbiler/kitchen-hub-v2.html and docs/CRIBBILER.md; this handoff.
- Evergreen preserves original light/dark token values. Added Cool Blue, Bright Morning and Sunset, each in light/dark. Separate color buttons and Light/Dark/Auto selector.
- Display preferences persist only in this browser; storage failure falls back gracefully. No family information or demo messages persist.
- Validation: JavaScript syntax passed; selected normal-text pairs passed 4.5:1 in all eight palettes (minimum 4.94:1 overall). Browser exercised all eight choices and verified selected state, expected palette backgrounds and 1920×1080 stage without overflow. Reload restored Sunset + Dark correctly. Evergreen + Auto restored before leaving preview.
- An initial browser startup error in injected selector code was corrected before validation. All eight selectors subsequently ran successfully.
- Not tested: physical Pi/touchscreen, full accessibility audit, HA/Immich/voice or application Bun checks. Only standalone prototype changed.
- Next: user can review colors in the top-right settings. Port approved design into React separately with the application verification gates. Color themes should not tint actual Immich photos.

## Bright Morning orange refinement

User requested a sunset-orange primary accent to distinguish Bright Morning from Evergreen. Updated only Bright Morning light/dark tokens and its palette swatch, plus the project brief. Day uses orange #ab4d16 on cream; night uses apricot #f2b36f on warm charcoal. Other palettes remain unchanged. Selected text contrast pairs passed (minimum day 5.01:1, night 6.84:1). Browser inspected both appearances and verified unchanged 1920×1080 stage bounds. No live app deployment.
