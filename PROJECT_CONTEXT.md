# Windows Desktop V2.0.6 Development Handoff

Updated: 2026-12-03
Status: 2026-12-03 用户已人工验收 Windows 源码浏览器界面。已验收的功能提交为 499c8a9；本次在独立发布工作树执行 Windows V2.0.6 封版。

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

## 封版批次与恢复点

从功能提交 499c8a9 建立 release/windows-v2.0.6。先固化说明及验收范围，再在同一冻结提交构建 Windows x64 便携包和干净源码包。使用离线 Mock、全新隔离用户、包扫描和回下载校验。恢复时先核对发布分支、标签、草稿和本地 SHA256SUMS.txt；若门禁失败，保留候选及具体诊断。

用户授权只新增 Windows V2.0.6 Release。保留现有 Latest 和其他平台资产。正式发布结果单独记入封版记录。

Windows 便携包仅构建桌面程序。源码保留预览后台任务所需的开发 CLI。使用已构建 EXE 的 Portable Photoshop 对接测试 3/3 通过。

## Windows V2.0.6 上传前验收 · 2026-12-03

- 发布分支为 `release/windows-v2.0.6`，程序和 CLI 冻结于 `effb830`。用户接受首次启动选中空的 FHL Images 配置，要求两个发行包均不带可用密钥。实测与验收口径详见 `V2.0.6_ACCEPTANCE_REPORT.md`。
- 从该冻结版仅修订发行文档，保留原候选。从最终文档提交封装，在新目录逐文件核对附件与原候选；沿用已验收的 EXE，后台任务验证继续使用离线 Mock。
- 恢复点：发布前核对附件摘要、待推送的 Git 历史、精确提交的 CI、专属标签和 Release 草稿。草稿及公开下载各复核一次。最终提交、附件摘要和公开链接记入本机封版记录。
