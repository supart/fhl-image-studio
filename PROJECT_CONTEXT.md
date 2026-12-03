# Windows Desktop V2.0.6 Development Handoff

Updated: 2026-12-03
Status: FHL endpoint and promotion URL update implemented; all offline gates passed; awaiting further V2.0.6 requirements.

## Workspace and base
- Worktree: I:\AI\Image-Studio\FHL-Image-Studio方汤圆版-桌面版整理\V2.0.6-开发版\桌面V2.0.6-开发工作树\源码
- Branch: `codex/windows-v2.0.6-development`
- Current base: `cbbc333edcf3a07872a8e932f0c3252d9b7b5dec`, the V2.0.6 baseline commit; its parent is local V2.0.5 candidate commit `381f9f39f2001d6dbb7f0624e05eb086170d181d`.
- `product-version.json` remains the sole version source: `2.0.6 / V2.0.6 / windows-v2.0.6-release`.
- Read-only remote recheck: `origin/main` is `29a8bad6eac778d1da724d375410c22c8bb8696d`, an ancestor of `release/windows-v2.0.5`; the candidate is 102 commits ahead with no fork. No `windows-v2.0.5-release` tag exists; `windows-v2.0.4-release` remains the latest formal Windows tag.
- V2.0.5 development and release worktrees remain untouched.

## Current batch
- Active Windows FHL requests and defaults use `https://www.007.team`; the top-bar registration URL uses the same host and keeps invite code `LPUH6EEHGK3R`.
- Exact legacy FHL saved profile URLs, including `/v1` and trailing slash variants, migrate at load while preserving profile fields; custom hosts remain unchanged. The app-managed CLI configuration is synchronized when the active migrated profile is restored.
- Historical June 2026 upstream measurements remain labeled as evidence against the previous host; they were not re-run against the new endpoint.
- Verification passed: focused frontend migration/transport/CLI-sync/Bridge/runtime tests (116/116); version sync; `git diff --check`; dev-check Fast and Batch; frontend typecheck/lint, Node (773 tests, 1 skipped), UI (139), Desktop/CLI Go test and vet, Worker (5/5), and local mock smoke.
- Windows frontend build passed in an isolated source snapshot (2,002 modules). Wails Windows build passed in the same isolated snapshot and produced only `.tmp/v2.0.6-fhl-address/windows-build-source/image-studio/build/bin/fhl-image-studio-v206-verification.exe`; existing worktree build output was not overwritten. Vite emitted existing chunk-size/dynamic-import warnings.
- Logs are under ignored `.tmp/v2.0.6-fhl-address/`. Tests used offline mocks only; no provider API, local credential, user data, release package, push, tag, or GitHub Release was created.

## Boundaries
- Modify only this V2.0.6 Windows worktree. Do not touch Android, macOS, Photoshop, Bridge Contract, V2.0.5 assets, or other project directories.
- Do not push, create/move tags, create a GitHub Release, or build a release package.
- Verification logs go under ignored `.tmp/v2.0.6-fhl-address/`.
