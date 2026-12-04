# Working on Cribbiler across GPT sessions

## Start every session

1. Read AGENTS.md, docs/CRIBBILER.md, and this file from the current repository.
2. Fetch current main and inspect open pull requests and their changed files. Do not rely on an older chat's repository snapshot.
3. Read the most recent relevant docs/handoffs/ entry, including entries on active branches.
4. Identify the task and files this session will change. If another open PR touches them, coordinate through the user or build on its current branch deliberately; do not overwrite it.

## Branches and changes

- Use a distinct branch per task/session, e.g. codex/home-layout-20261203 or home/pi-voice-20261203.
- Keep main as the integrated baseline. Use pull requests to make changes visible and reviewable.
- Do not share a working branch between simultaneous sessions without explicit coordination.
- Never force-push, reset, or discard another session's work. Fetch again before writing to an existing branch; use current file SHAs or expected branch-head SHAs for API updates.
- A branch or handoff note is coordination, not an automatic lock. Concurrent edits can still conflict.
- Commit and push useful checkpoints before switching computers; uncommitted files remain on that machine.
- Changes in GitHub do not automatically update a running wall or server. Deployment is a separate step.
- Before integrating, compare with current main and resolve conflicts while preserving both sessions' intent.
- Use draft PRs for unfinished work. Record exactly which checks ran and which did not.

## Handoffs

Use one uniquely named Markdown file per task under docs/handoffs/ instead of having simultaneous sessions rewrite a single status file. Include:

- Date, task, branch, and base commit.
- Scope/files, completed work, and decisions versus assumptions.
- Validation actually performed and known limitations.
- Next steps and overlap with other work.

Do not put credentials, personal data, or private host addresses in handoff notes. This repository is public.

## Plain-language Git

- Repository: shared project files and their history.
- Branch: an isolated set of proposed changes.
- Commit: a saved checkpoint.
- Pull request: a reviewable proposal to combine a branch into main.
- Merge: integrate that proposal. It does not deploy the application.

## Home-session starting prompt

"Continue Cribbiler from https://github.com/kermyb123/Cribbiler/blob/codex/cribbiler-preview7-20261204/CONTINUE_HERE.md and read docs/handoffs/2026-12-04-pi-home-transfer.md plus AGENTS.md, the current brief, collaboration guide and active PRs. This is a continuation on the same Pi 5, which I am bringing home from work. First help reconnect it to my home network; do not reflash. Trixie 64-bit Desktop and ReSpeaker v1 raw audio already work. HDMI remains the intended speaker output. The Pi itself will host the app; no additional Cribbiler server is required. Continue from approved Preview 7, preserve all prior work, use a separate branch for new changes and save a handoff. Backups to my NAS plus encrypted Google Drive copies and an SD restore test still need implementation."

Read the explicit current branch while PRs remain unmerged; main alone does not contain the custom work. Fetch latest refs before continuing. Private network/account information belongs in private configuration/chat, not this public repository.
