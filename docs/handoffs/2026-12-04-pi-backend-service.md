# First Pi dashboard launch and backend service

Branch codex/pi-service-20261204, based on 6a7950786c049e85f06ef53be251590a66a91b4a. Keeps the approved Preview 7 and Pi motion fix/backup stack. Prior app source is unchanged in this task.

## Observed state

User reports all 3507 tests passed (0 failures, 478.95 seconds), then initialized/started the baseline app. Dashboard works on the PC and now on the Pi touchscreen. Pi-local curl returned HTTP 200 for both /panel and /api/panel. The apparent browser failure was caused by a keychain prompt hidden beneath the browser, identified by the user; do not attribute it to GPU/network issues or disable GPU acceleration as a permanent workaround. The user confirms the dashboard is fine. A temporary Chromium profile test had been suggested but execution was not confirmed.

Current display is smaller than the arriving final touchscreen and also supports touch. Original Burrow production UI is running; approved Cribbiler Preview 7 remains a standalone prototype awaiting production integration. HDMI remains playback and HAT capture remains microphone routing; no audio settings changed.

## Authorized next work

User explicitly requested making the backend survive SSH disconnect and start at boot. Added deploy/raspberry-pi/cribbiler.service, its README and tools/install-pi-service.sh. Unit runs the known Bun/server path as pi from the existing checkout; fixed PATH includes bunx. Existing database and client build required. Installer refuses existing unit/occupied app port, verifies unit on the Pi before installation and enables/starts it using normal sudo. No seed, database reset, private configuration write, credential storage or network/audio change. Browser kiosk launch remains separate next work after service verification.

## Validation status

Assistant reviewed startup/default DB paths and official systemd service/exec docs. No Bun/systemd runtime available in assistant Windows environment and direct Pi SSH unavailable. Installer must be run on the Pi; no service installation or reboot success is yet claimed. Its systemd-analyze verify and local HTTP readiness check run on installation. User should report final output, verify dashboard survives closing SSH, then verify enabled/active/API HTTP 200 after reboot. Do not rerun the entire unchanged application suite for these deployment-only files.

## Continuation

Fast-forward the Pi's clean home branch from the service branch, Ctrl+C only the known manual bun start, then bash tools/install-pi-service.sh. If existing-unit/port/preflight errors occur, inspect and preserve the setup. After ready, confirm restart/boot. Then configure Chromium kiosk startup without suppressing the real keychain issue or changing audio. Keep the actual Pi and GitHub aligned through tracked files, with explicit installation for systemd copies. Continue approved Preview 7 integration and existing household services; prioritize practical progress and proportional testing. Full SD image was reported made; explicit image verification output/spare-card restore is still not established. NAS/off-site/scheduled app backups remain future work.
