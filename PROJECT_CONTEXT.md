# Windows Desktop V2.0.6 Development Handoff

Updated: 2026-12-03
Status: Independent baseline complete; waiting for feature requirements. No product behavior changed.

## Workspace and base
- Worktree: I:\AI\Image-Studio\FHL-Image-Studio方汤圆版-桌面版整理\V2.0.6-开发版\桌面V2.0.6-开发工作树\源码
- Branch: codex/windows-v2.0.6-development
- Starting commit: 381f9f39f2001d6dbb7f0624e05eb086170d181d, the clean local Windows V2.0.5 candidate; it was not formally released.
- product-version.json is the sole version source and is set to 2.0.6 / V2.0.6 / windows-v2.0.6-release.
- Read-only audit: origin/main (29a8bad6eac778d1da724d375410c22c8bb8696d) is an ancestor of the selected base; the candidate is 102 commits ahead with no fork. No windows-v2.0.5-release tag exists; windows-v2.0.4-release remains the latest formal Windows tag.
- The existing V2.0.5 development worktree remains at 472c9a682906799af678095a1ff338a3727c419e with 20 modified paths and one untracked record; it was not touched.

## Baseline changes
- Synchronized active version metadata and the Windows release workflow default using scripts/sync-version-metadata.mjs.
- Updated AGENTS.md, PROJECT_CONTEXT.md and CHANGELOG.md; added the V2.0.6 development-draft release notes and the dated baseline record.
- No business feature or release package was added.

## Verification
- Passed: version sync check, git diff --check, dev-check Fast and Batch.
- Batch: frontend typecheck/lint, Node 771 tests (1 skipped), UI 139, Desktop/CLI Go test and vet, Worker 5/5, and local mock smoke.
- Windows frontend build passed with 2,002 modules. Wails Windows build passed from image-studio in 31.112s; it emitted a local development executable only. No Portable package, installer, or release was created.
- Wails regenerated only whitespace in the tracked model binding; the generated formatting-only change was restored to its original content. Verification logs are under .tmp/v2.0.6-baseline/.

## Boundaries and next step
- Keep the V2.0.5 behavior contract in AGENTS.md intact. Use offline mocks; do not access local credentials or user data.
- Do not push, tag, create a GitHub Release, or modify other projects.
- Await the user's concrete V2.0.6 feature requirements before changing product behavior.
