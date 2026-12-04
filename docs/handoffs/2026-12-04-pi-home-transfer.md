# Pi setup and move-home handoff — December 4, 2026

## Resume here; this is a continuation

The user is taking the already configured Pi from work to home and continuing from a different computer/GPT session. Do not restart the project, reflash the card, change OS, assume main includes the custom work, or undo the working audio configuration. First reconnect the Pi to the home network, then continue application setup. The user prefers short commands sent in small, individually runnable blocks; large pasted scripts were impractical.

- Repository: `kermyb123/Cribbiler`.
- Current branch: `codex/cribbiler-preview7-20261204`.
- Handoff base: `66dab8871d601f7d6d74526ee465a01f567bf299`; this documentation checkpoint follows that commit.
- Canonical design source: `design/cribbiler/cribbiler-preview-7.html`.
- User called the design a great beta. Treat Preview 7 as the approved design baseline for implementation, not as an already integrated/deployed production application.
- PRs #1–#5 were inspected for this handoff: all open and unmerged. Chain: kickoff (#1) → color themes (#2) → home continuation (#3) → Preview 6 (#4) → Preview 7 (#5). Earlier previews and branches are preserved. Inspect current heads again; create a separate branch for new implementation work and preserve concurrent edits.
- Read AGENTS.md, docs/CRIBBILER.md, docs/COLLABORATION.md, root CONTINUE_HERE.md and the Preview 7 handoff before code changes.

## Confirmed architecture and hardware

The **Pi 5 itself will host Cribbiler's backend, SQLite database and local photo cache, as well as the Chromium touchscreen interface and eventual voice satellite**. An additional Cribbiler server is optional and is not the selected plan. Earlier brief text about requiring a home application server is superseded.

- Raspberry Pi 5, previously identified as 8 GB RAM.
- 128 GB microSD card, already flashed and booting.
- ReSpeaker 2-Mic Pi HAT **v1.0**, WM8960-based, fitted and working for direct ALSA capture/playback.
- 27-inch landscape touch display planned; initial app canvas 1920×1080. Final monitor model and native resolution remain unconfirmed.
- Home monitor and final intended screen have audio. **HDMI must remain the default playback output**; HAT microphones are the intended capture input.
- A speaker connected to the HAT's 3.5 mm jack was only a temporary workbench playback test. Its powered/passive type was not confirmed. Do not redesign the installation around that output.
- Pi 5 uses micro-HDMI; user found a suitable cable and accessed its desktop/terminal.
- Keep existing HA Cloud STT, connected LLM and Pocket TTS on the existing services; inspect the actual Assist pipeline later. Existing Immich remains the photo library. No new HA/LLM/Immich instance is required on the Pi.

## OS and access already confirmed by the user

The final OS choice was **Raspberry Pi OS 64-bit standard Desktop, Debian 13 Trixie**. Earlier consideration of Bookworm was a fallback and is superseded by successful Trixie hardware tests.

User-supplied outputs:

- `PRETTY_NAME="Debian GNU/Linux 13 (trixie)"`.
- `DEBIAN_VERSION_FULL=13.8`.
- `uname -m`: `aarch64`.
- `uname -r`: `6.18.65+rpt-rpi-2712`.
- SSH access from the user's work computer was established. User/network details are deliberately excluded from this public handoff; ask in private chat only if needed.
- `device-tree-compiler` 1.7.2-2+b1 and `curl` 8.14.1-2+deb13u7 were already installed. apt update succeeded; nine packages were reported upgradable. No full upgrade was performed in this conversation.
- No Bun installation, Cribbiler clone/build/service, production data migration or Linux Voice Assistant installation has been performed/verified on this Pi yet.

## Exact audio overlay installed

Stock configuration initially registered only the two HDMI outputs and no capture device. Stock `wm8960-soundcard.dtbo` existed but was not enabled. We used **Seeed's v1-specific overlay**, not the older all-purpose seeed-voicecard installer or a replacement kernel.

Verified source repository: [Seeed-Studio/seeed-linux-dtoverlays](https://github.com/Seeed-Studio/seeed-linux-dtoverlays).
Pinned source commit: `b020dd87b8a61c861a0afd0c42d2dd2cf03201c4`.
Source path: `overlays/rpi/respeaker-2mic-v1_0-overlay.dts`.
The inspected source includes BCM2712 compatibility, the WM8960 MCLK reference and `i2s_clk_consumer`.

Pi-local working files:

- `~/cribbiler-setup/audio/respeaker.dts` — downloaded source, 1,984 bytes reported by curl.
- `~/cribbiler-setup/audio/respeaker.dtbo` — compiled successfully with `dtc -@ -I dts -O dtb -o respeaker.dtbo respeaker.dts`.
- Installed as `/boot/firmware/overlays/respeaker-2mic-v1_0.dtbo`.
- Backup made with the instructed `cp -an` command: `/boot/firmware/config.txt.before-respeaker`. Existence/content not separately verified; check before relying on it.
- Appended to `/boot/firmware/config.txt`:

```ini
[all]
# ReSpeaker 2-Mic HAT v1
dtoverlay=respeaker-2mic-v1_0
```

Existing configuration lines were retained, including `dtparam=audio=on`, `dtoverlay=vc4-kms-v3d` and the Pi 5 `dtoverlay=nospi10` section. No SPI/LED/button setup has been completed or tested.

After reboot, both `arecord -l` and `aplay -l` show:

- Card ID `seeed2micvoicec`, device 0.
- Device description `1f000a4000.i2s-wm8960-hifi wm8960-hifi-0`.
- Card number was 2 at work; use the card ID in commands, not a hard-coded number.
- Two HDMI cards also remain present: `vc4hdmi0`, `vc4hdmi1`.

## Working mixer settings and actual tests

Initial HAT mixer state: Headphone 0%, Playback 84% / -20 dB, left/right PCM output switches off, left/right Input Mixer Boost switches off. Capture was already 100% / +30 dB; separate input boost volume was 0 dB. Lack of clipping does not prove gain is low.

These adjustments produced a clear voice recording/playback according to the user:

```bash
amixer -c seeed2micvoicec sset 'Headphone' 80%
amixer -c seeed2micvoicec sset 'Playback' 100%
amixer -c seeed2micvoicec sset 'Left Output Mixer PCM' on
amixer -c seeed2micvoicec sset 'Right Output Mixer PCM' on
amixer -c seeed2micvoicec sset 'Left Input Mixer Boost' on
amixer -c seeed2micvoicec sset 'Right Input Mixer Boost' on
```

Headphone started at 70%, the user heard a low test tone, then it was increased to 80%. User confirmed normal voice recording/playback as good. No objective gain, RMS/peak, clipping, far-field or acoustic echo-cancellation measurement was performed.

Commands used successfully (five seconds of speech):

```bash
arecord -D plughw:seeed2micvoicec,0 -f S16_LE -r 16000 -c 2 -d 5 ~/mic-test.wav
aplay -D plughw:seeed2micvoicec,0 ~/mic-test.wav
```

Known-tone playback test:

```bash
speaker-test -D plughw:seeed2micvoicec,0 -t sine -f 440 -c 2 -l 1
```

The recording stays on the Pi; no recording was uploaded or committed. The user later said audio was fine for now. Keep current gain until actual placement can be measured.

## Reboot persistence: important unresolved detail

`sudo alsactl store` was run before a reboot. After reboot, sound was absent:

- Headphone had returned to 0%.
- Left Output Mixer PCM remained on.
- Left Input Mixer Boost remained on.
- `alsa-restore.service` was active (exited), status 0/SUCCESS; output contained truncated ALSA use-case-manager messages. Full messages were not collected.
- Running `sudo alsactl restore seeed2micvoicec` manually restored audible sound. This demonstrates the saved state works when restored manually; it does **not** prove the exact cause of the boot-time volume reset.
- Hypothesis: desktop audio policy/route restoration or boot ordering. No persistent override, delayed boot script, WirePlumber reset/disable or new service was installed. Do not report this as fixed or apply a global audio workaround without diagnosis.

User then clarified that HDMI should stay default because both home/final monitors have speakers. The HAT jack is temporary and its persistent volume is **not a blocker** unless the user chooses to use it permanently. After manually restoring volume, the latest fresh voice test was reported good.

Last `wpctl status` observation:

- PipeWire 1.4.2.
- Default sink was an HDMI digital-stereo output, volume 0.40.
- A separate generic Built-in Audio Stereo sink existed, volume 0.40 (likely HAT but detailed inspect was not obtained).
- Default source was generic Built-in Audio Stereo, volume 1.00 (likely HAT given the only capture hardware; inspect still needed).
- All three ALSA devices had generic Built-in Audio labels. Numeric PipeWire IDs are ephemeral; do not hard-code the work-session IDs into configuration.
- The 1.4.2 shown beside WirePlumber clients is a PipeWire protocol/library label, not a verified WirePlumber package version.

Before routing real voice, inspect the home session's nodes to verify **ReSpeaker capture + correct HDMI playback**. HDMI playback with the home monitor has not yet been tested.

## Mounting and acoustics

User wants the Pi/HAT **behind the screen** for a clean interface with no bulky/unsightly bezel. Proposed approach: put the mic positions near the lower edge with discreet underside openings, keep cooling fan/exhaust away, and consider a short GPIO extension only if needed. That is a proposed mechanical approach, not a validated enclosure or wiring plan.

Before committing a mount, compare exposed versus behind-monitor recordings using normal voices at kitchen distances. Evaluate fan/speaker noise, vibration and echo with the real display. Do not try to compensate for blocked microphones simply by raising gain. No enclosure, mic repositioning or GPIO-extension hardware has been built/tested.

## Move to the home network

1. Before transport, shut down normally, wait for shutdown to finish, then disconnect power. Do not remove/reflash the configured card.
2. At home, Ethernet to the home router/LAN is the simplest initial connection if available. Let DHCP assign a home address. The work network address is not a home address and must not be hard-coded.
3. For Wi-Fi, use the local monitor/desktop network controls to join the home Wi-Fi. Enter SSID/password locally; keep them out of this public repository.
4. On the Pi's local terminal, run `hostname -I` and `whoami`; obtain the hostname locally as needed. Find the device in the router's DHCP list if preferred. SSH from the home computer using the existing Pi account and newly assigned address. A hostname.local address may also work if mDNS is available; use the IP if name discovery fails.
5. Bring the correct micro-HDMI cable and connect the audio-capable home monitor. Re-check OS/kernel only if changed, then `arecord -l`, `aplay -l` and `wpctl status`. Inspect actual node identities before selecting defaults. Keep HDMI output and HAT capture as the goal.
6. Make a short fresh recording and test playback through the actual HDMI monitor/PipeWire route. Do not assume that a direct HAT-jack test verifies HDMI or the voice pipeline. If the HAT jack is needed temporarily and silent, the manual restore command above was verified; permanent jack-volume persistence is deferred.
7. Record the new address and any credentials only in private configuration/chat, not public notes. A home DHCP reservation can be decided once connectivity works. No network settings are preconfigured for the home LAN in this work.

No reflashing or repeat driver installation should be needed just because the network changes.

## Backup and recovery: agreed plan, not yet implemented

User has a home NAS and Google Drive. Plan:

- NAS as primary destination for automatic daily application/database/private-configuration backups.
- Encrypted off-site copies to Google Drive; store encryption recovery material separately and privately.
- Full offline microSD recovery image after the working base setup and after major milestones; do not treat an uncoordinated copy of an actively changing root filesystem as a verified image.
- SQLite-safe database backup/export plus application config, custom overlay/source and startup scripts. Retain reproducible software versions/setup notes in Git, while keeping credentials, actual DBs, family content and recordings out of Git.
- Test restoration onto a spare microSD and verify boot, data and integrations before depending on the system.
- NAS share/protocol/path/account, retention, schedule, Google Drive configuration and encryption key handling remain undecided. No backup jobs, Drive connection, SD image, verified boot-config export or restore test were configured/performed yet.

Do not mark the Pi protected merely because setup notes were committed. Configure and test the backup at home, ideally before major installation changes.

## Continue application work after the move

1. Reconnect to the Pi and verify hardware/network/HDMI audio baseline above. Capture a recovery checkpoint.
2. Read current project instructions/PRs from the active branch. Keep Preview 7 as the approved beta design; do not launch upstream main and claim it contains that interface.
3. Confirm the desired native Bun/service installation details on the Pi (the user has generally preferred avoiding Docker in prior work; this project's installation method has not been finalized). Inspect installed tools first. Do not assume Bun, Git, FFmpeg or voice packages are installed.
4. Establish an isolated runnable application/database baseline and complete required checks. Preserve any real data; do not blindly seed/reset a real installation. Port the approved interface into React and connect existing persistence/auth boundaries. Preview 7 is not already a production React implementation.
5. Add Immich photos, HA weather/selected devices and calendar connections individually, using private credentials. No actual service endpoints/keys were configured in this conversation.
6. Inspect/reuse existing HA Assist (HA Cloud STT + connected LLM + Pocket TTS), then configure/test the Pi voice satellite and correct mic/speaker routing. The existing wrapper relies on LVA internals; validate/pin compatible versions rather than blindly installing an arbitrary latest release.
7. Measure responsiveness on the Pi/final screen; trim unneeded packages/services only after a working baseline. User prioritizes smooth/fast operation, reliable recovery and clean behind-screen mounting.

## Validation and scope of this checkpoint

Hardware facts above come from command output and user reports in chat; the assistant did not SSH into the Pi or execute these Pi changes directly. Documentation reflects the actual observed successes/limitations, not an assumed installation. No recording, credential or private network address is stored in this public handoff.

This checkpoint changes documentation only. Prototype/app sources, other branches, Pi configuration and actual services are untouched by the commit. See Preview 7's own handoff for its 14 isolated DOM checks and unperformed browser/physical-touch validation. No production test suite was rerun for this docs-only checkpoint.
