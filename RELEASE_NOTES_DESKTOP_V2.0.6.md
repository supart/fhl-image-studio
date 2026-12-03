# FHL Image Studio Windows Desktop V2.0.6 — Development Draft

Status: Development update. This is not a release announcement and no release package has been created.

V2.0.6 starts from the clean local Windows V2.0.5 candidate commit 381f9f39f2001d6dbb7f0624e05eb086170d181d. This development update is limited to the FHL endpoint, exact legacy-profile migration, and promotion-link address requested for V2.0.6; no unrelated product behavior is included.

## Development changes

- Windows FHL API defaults, provider routing, and the top-bar registration link now use `https://www.007.team`.
- Saved Profiles using the exact previous FHL host migrate to the new base URL on load, including legacy `/v1` and trailing-slash forms. Profile credentials, models, and other settings are preserved; custom hosts are unchanged.
- The registration invite code remains `LPUH6EEHGK3R`.
- No other business behavior is changed in this development update.

## Compatibility baseline

- Preserve API Key and Windows Credential Manager storage semantics; a fresh install has no API and no active Profile.
- Keep gpt-5.6-sol as the default text model and keep text API and Images API configuration independent.
- Preserve provider-driven exact GPT Image 2.x catalogs, disabled unavailable entries, gpt-image-2 ordinary/legacy green-screen behavior, and eligible GPT Image 2.5+ transparent PNG with real Alpha validation.
- Preserve Images generations, Images edits, Responses image_generation, Photoshop Bridge v1 endpoints and capability negotiation.
- Preserve the Portable integration filename and six-field format, repeated multipart image fields, local-edit crop/camera/paste-back behavior, Windows Portable data directories, and frozen batch/task/history/retry snapshots.

This draft makes no claim that V2.0.5 or V2.0.6 has a Windows GitHub Release. No tag, push, or release is part of the current development baseline.
