# Windows Desktop V2.0.6 Development Rules

## Current development entry

- This worktree is the only Windows V2.0.6 development entry: V2.0.6-开发版\桌面V2.0.6-开发工作树\源码.
- Branch: codex/windows-v2.0.6-development.
- Starting commit: 381f9f39f2001d6dbb7f0624e05eb086170d181d, the clean local Windows V2.0.5 candidate after the 2026-11-10 refresh. It was not formally released.
- product-version.json is the sole product version source. Sync active metadata with node scripts/sync-version-metadata.mjs --write and verify with --check.
- Current V2.0.6 feature request: update the Windows FHL API and promotion address to https://www.007.team, keep invite code LPUH6EEHGK3R, and migrate only saved profiles that exactly match the legacy FHL host. Do not infer additional feature changes.

## Scope and safety

- Develop in the Windows V2.0.6 development worktree; freeze and package in its isolated V2.0.6 release worktree. Keep the V2.0.5 development tree, V2.0.5 candidate, V2.0.4 release tree, V2.0.3 assets, and all other projects untouched.
- For the approved Windows V2.0.6 release, publish only release/windows-v2.0.6, its annotated windows-v2.0.6-release tag and the corresponding stable Release. Preserve the existing Latest selection and every other platform release.
- Do not read, copy, migrate, package, or log local API keys, tokens, Credential Manager contents, config/cli.env.local, config/webview/, WebView data, user images, PSDs, history, tasks, logs, or generated output.
- Use offline mocks and local fixtures only. Do not call real or paid text, reverse-prompt, model-catalog, or image-generation APIs.
- Do not modify Android, macOS, Photoshop plugin sources, the independent FHL-PS-Bridge-Contract, or Adobe side-loading directories.

## V2.0.5 behavior contract

V2.0.6 must retain the complete Windows V2.0.5 behavior unless a later user requirement explicitly changes it:

- Release packages contain no API keys. A fresh install selects the empty FHL Images profile. Both image generation and prompt optimization remain unready until the user configures the corresponding credentials.
- Default text model remains gpt-5.6-sol.
- Text-model and Images API configuration, credentials, and model catalogs stay independent.
- Keep existing FHL, APIMart, and RunningHub profiles and configuration flows unchanged.
- Use https://www.007.team as the active FHL API and registration host; migrate exact legacy FHL profile URLs while preserving credentials and profile settings.
- Show exact GPT Image 2.x models returned by the active provider catalog; keep unavailable models visible but disabled with their reason.
- gpt-image-2 keeps ordinary-image and legacy green-screen compatibility behavior.
- Eligible exact GPT Image 2.5+ models may use transparent PNG only when provider, model, and route capabilities allow it; validate real Alpha.
- Keep Images generations, Images edits, and Responses image_generation routes.
- Preserve Photoshop Bridge v1, /health, /session, /profile, and capability negotiation.
- Preserve the Portable integration filename and six-field format, repeated multipart image fields for multiple references, and local-edit crop/camera/paste-back relationships.
- Preserve the Windows Portable user-data directory structure.
- Preserve frozen batch, task, history, and retry parameter snapshots.

## Workflow and checks

- Record each meaningful batch in docs/changes/; keep PROJECT_CONTEXT.md as the concise current handoff and update it after each completed batch or meaningful failure.
- Run applicable checks with offline mocks. Baseline gates include version sync, git diff --check, Desktop/CLI Go test and vet, frontend typecheck, Node/UI tests, lint, Windows build, Worker tests, and:
  - powershell -ExecutionPolicy Bypass -File .\scripts\dev-check.ps1 -Level Fast
  - powershell -ExecutionPolicy Bypass -File .\scripts\dev-check.ps1 -Level Batch
- Do not use git reset, git clean, squash, or history rewriting. Keep verification logs under ignored .tmp/ paths.
