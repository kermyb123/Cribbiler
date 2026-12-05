# Pi runtime and motion-test investigation

Based on backup checkpoint 22645abc3888c5e046836d1997c95e76b32ffcea. New diagnostic branch codex/pi-motion-check-20261204; Pi has its own home/pi-install-20261204 branch. All prior work remains preserved.

## Confirmed by user output

- Selected boot/audio configuration archive verified successfully on the PC.
- User reported full offline microSD image completed, then reported Pi ready after instructions to verify/eject/reboot. An explicit image verification result or spare-card restore result was not supplied; do not claim a completed restore test.
- Bun 1.4.5 (a7733435c), Chromium 156.0.8078.129 on Trixie. Frozen dependency install succeeded (100 packages).
- Bun and bunx require ~/.bun/bin on PATH in the active SSH session. export PATH="$HOME/.bun/bin:$PATH" resolved the initial missing bunx error. Verify future service PATH independently.
- verify-custom passed. Vite production build passed in 6.57 seconds with a bundle-size warning. No production changes have been made. Database seeding and app startup have been instructed but are not yet confirmed; preserve any existing database.
- Full test run: 3504 pass, 3 fail, 3507 tests across 273 files, 477.92 seconds. Dinner wall test exceeded 5 seconds. Focused rerun with 30-second default timeout: 7 pass, 2 fail, 3498 filtered. Dinner assertion passed in 5121.11 ms.
- Remaining real FFmpeg tests both miss one loop frame: 177 vs 178 and 57 vs 58. Conversion, codec, pixel format, scaling and frame rate assertions passed before the latter frame-count failure. Do not lower expectations to conceal the mismatch.
- Pi FFmpeg: 7.1.5-0+deb13u1+rpt2, gcc 14, aarch64, libx264 enabled.

## Diagnostic only, not a fix

Added tools/check-motion-timestamps.ts. Uses the app's ffmpegArgs with synthetic one- and three-second clips, then compares the unchanged graph against a subprocess-only candidate appending setpts=N/(30*TB) after concat. Each output is decoded/count-checked by ffprobe. Does not alter production code, tests, OS settings, private media or database. Fresh OS temporary files are removed in finally. FFmpeg's setpts documentation describes count-based constant-rate timestamps; overlap/rounding at concat is a hypothesis until the device comparison proves it.

Assistant has not run this diagnostic: Bun/FFmpeg are unavailable in this Windows execution environment, and direct SSH remains unavailable. User should fast-forward the clean Pi branch from this diagnostic branch and run bun tools/check-motion-timestamps.ts. If the working tree has changes or fast-forward fails, stop and inspect; never reset/discard. No production verification gates are claimed for this diagnostic-only change.

Next: inspect the two variant counts; if candidate is correct, propose a minimal production change, retain frame order/count regression tests, run focused motion tests and normal gates. Then continue initial app startup and approved Preview 7 integration. Main and PRs #1-6 remain unchanged/unmerged.

## First device diagnostic result

The user ran the diagnostic on the Pi. Current and setpts-only variants both produced 57 frames for the 30-frame source and 177 for the 90-frame source. This rules out the proposed timestamp-only repair as sufficient; no production change was made. Extended the same diagnostic to count frames after fps/scale, in the reversed interior and after concat via raw framehash output, then compare H.264 output sync modes (default, passthrough, explicit CFR and exact clock/passthrough). This expanded device check remains pending. No full-suite rerun is needed until there is a justified production repair.
