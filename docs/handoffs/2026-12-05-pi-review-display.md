# Pi review, final display and beta deadline — December 5, 2026

Continuation of PR #12 on `codex/preview7-integration-20261204`, based on application commit `fd715beec6b720f7992914835639c9e1a67e4ff5`. Documentation update only; no application, device, audio or startup changes.

## Deadline moved forward

User moved the beta deadline to the end of next week. Treat **Friday, December 11, 2026** as the installed, usable beta target, leaving time for stabilization and final setup before Christmas. Prioritize touch/startup, persistent family tools, real photo/calendar/service connections, essential home controls and recovery. Optional animations and major repository cleanup follow the beta. This prioritization does not remove the recorded feature requests; remaining work must stay explicit.

## Confirmed since the integration handoff

- [Linux CI](https://github.com/kermyb123/Cribbiler/actions/runs/47474848355) completed successfully: frozen install, TypeScript, verify-custom, full tests and production build. Earlier Windows-specific failures are not a failed Linux gate.
- The user's Pi checkout was clean before the review update; its prior installation branch was preserved. The review instructions create `home/preview7-review-20261205` from the exact checked application revision.
- Application snapshot reported `SNAPSHOT VERIFIED`, SQLite integrity `ok`, approximately 1032 KB and 5 media files. The user copied the snapshot folder off the SD card to the agreed PC backup location and confirmed the copied database SHA-256 matches `snapshot-verified.json`. This verifies that database transfer, not a full-card recovery or actual backup restore.
- User reported 11 feature tests passing with no failures after the build/test instructions. Existing backend service was restarted, and the user confirmed `/panel/cribbiler` works from the PC.
- Initial PC requests were refused because `BURROW_WALL_NETS` was unset (loopback-only default). A specific review-PC address was added alongside loopback in the Pi's private `.env`; the user confirmed access works. No network addresses or private configuration are recorded here. Other clients need deliberate configuration later.

## Final screen

User confirmed native **2560 x 1440**, landscape 16:9, for the final 27-inch touchscreen. Keep the existing 1920 x 1080 logical canvas and fit-to-viewport implementation. A 2560 x 1440 CSS viewport scales it uniformly by 4/3; desktop scaling, browser zoom and device pixel ratio determine the actual CSS viewport. Do not assume those settings, refresh rate, monitor model or touch mapping have been verified.

The smaller screen currently attached to the Pi supports touch; its native resolution is still unknown. Test typing, drawing, scrolling, frame wake and actual touch targets/readability on it now; repeat display, audio and behind-screen microphone checks when the final hardware arrives.

## Immediate next step: one-off touchscreen review

Current Chromium is probably in kiosk mode. Automatic startup still opens original `/panel`. Preserve the installed launcher and dedicated `~/.config/cribbiler/kiosk-profile`; retain the existing keyring-free setup.

Proposed manual test (not yet reported executed): on the physical Pi keyboard, close the browser with Alt+F4, then open a terminal from the Pi desktop so it inherits the Wayland session. Run the installed launcher with only its URL changed in memory:

```bash
sed 's|7780/panel$|7780/panel/cribbiler|' \
  ~/.local/bin/cribbiler-kiosk | bash
```

This leaves the installed launcher and autostart files unchanged. A plain SSH shell lacks the desktop session variables expected by the launcher. After the user accepts the touchscreen review, update startup in a separately verified step; until then reboot retains the original route. Direct assistant SSH remains blocked.
