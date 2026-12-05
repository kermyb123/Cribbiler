# Pi motion-loop output cadence candidate

Branch codex/pi-motion-cfr-20261204 is based on 2fe752ba4f191b6b779e4b9361ece6205d161a5d from the diagnostic branch. Preserves the Preview 7 and backup branch stack. User explicitly requires the repair to be on both the Pi and GitHub; use a fast-forward Git update on the Pi, never an untracked machine-only patch. No merge to main or deployment is implied by the draft PR.

## Device evidence

On Pi FFmpeg 7.1.5, the one-second synthetic source has 30 frames. fps/scale produces 30 raw frames, reversed interior 28, joined filter 58. Default MP4 encoding, setpts-only and passthrough each produce 57 decoded frames. Explicit output -r 30 -fps_mode cfr produces 58 decoded frames. The diagnostic then stopped on an invalid final combination (-r with passthrough), which was an assistant diagnostic error, not an app/runtime problem. Therefore the three-second candidate and frame-order assertions remain unverified.

## Proposed production repair

server/modules/pensieve/motion.ts adds explicit output -r 30 -fps_mode cfr after the existing 30-fps input filtering/forward-reverse join. No global FFmpeg, OS, audio, networking or database change. test/wall-motion-server.test.ts updates only its exact argument-array contract; existing 178/58 frame counts, mirror-frame ordering checks, codec, dimensions, silence and faststart assertions remain unchanged. A correct count alone is insufficient; the existing frame-order tests must pass.

The diagnostic removes the invalid exact-clock/passthrough candidate. Its encoding comparisons strip app-level output cadence flags from subprocess argument arrays before applying each candidate so the original default remains reproducible after the repair. Production behavior is untouched by the diagnostic.

## Validation status and next actions

The change is saved on GitHub; application validation is pending on the Pi. Assistant cannot execute Bun/FFmpeg here or directly SSH into the Pi. Prior baseline verify-custom/build passed; prior full test run had 3504 pass and 3 fail, and the focused dinner rerun passed with longer timeout. Do not mark the repair complete until the real tests pass.

From the clean Pi home/pi-install-20261204 branch: git fetch origin; git merge --ff-only origin/codex/pi-motion-cfr-20261204. Stop and inspect any failure without reset/discard. Then run bun test test/wall-motion-server.test.ts --timeout 30000. If focused checks pass, run verify-custom, direct tsc, build, and full suite with a Pi-appropriate default timeout. Export/restore/roundtrip gates must use an isolated scratch database, never reseed a real database. Record actual results and Git revision. App seed/startup and approved Preview 7 production integration remain pending.

## Focused validation confirmed on the configured Pi

User applied the GitHub change to the Pi and ran bun test test/wall-motion-server.test.ts --timeout 30000. Result: 25 pass, 0 fail, 228 expectations, 12.90 seconds on Bun 1.4.5 / FFmpeg 7.1.5. The 178-frame three-second test including mirrored frame signatures passed; portrait 4K conversion/58-frame loop and 2400-wide codec/faststart test also passed. Background worker, retry, cache bounds, silence, LAN/security and range checks all passed. This verifies the targeted repair on the Pi, with the same production source saved in GitHub. Broader verify-custom, direct tsc, build, full suite and isolated export/restore/roundtrip gates remain pending after the repair. Do not claim full-release verification or a deployed integrated Preview 7.
