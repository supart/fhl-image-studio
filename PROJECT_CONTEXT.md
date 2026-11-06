# FHL Studio Windows V2.0.5 开发交接

## 当前基线

- 开发目录：`V2.0.5-开发版\桌面V2.0.5-开发整合包\源码`。
- 分支：`codex/windows-v2.0.5-development`。
- 起始提交：`f429b31a7360cd1561a1a3efc40c24a388053c06`（V2.0.4 正式发布结果记录）。
- 当前基线提交：本分支 HEAD（以 `git rev-parse HEAD` 为准；本批最终哈希见交接汇报）。
- 上游正式基线：`release/windows-v2.0.4`；正式标签 `windows-v2.0.4-release` 指向 `66b96dbc5f4ec9d395072c381404444016943dfe`。
- 版本清单：`product-version.json` 已切换为 `2.0.5 / V2.0.5 / windows-v2.0.5-release`。
- 当前阶段：只建立开发基线，不开发新业务功能，不生成正式 Portable，不打标签，不推送，不创建 Release。

## 保持不变的初始行为

- 默认无 API、无活动 Profile；API Key 与 Credential Manager 存储语义保持 V2.0.4。
- 默认文本模型 `gpt-5.6-sol`。
- Photoshop Bridge v1 与 `/health`、`/session`、`/profile`、capabilities 协商保持不变。
- Portable 对接文件仍使用原文件名和六字段格式；Windows Portable 数据目录结构不变。
- 多图参考仍重复发送 multipart `image`；局部重绘裁切与贴回关系不变。

## 本批变更

- 建立独立 Git worktree 和开发分支，未携带 V2.0.4 工作树的未跟踪交接文件。
- 通过现有版本同步脚本更新 Wails、前端、CLI、客户端和 E2E 入口版本元数据。
- 新增 V2.0.5 开发规则、发布说明草案、CHANGELOG 条目和基线变更记录。
- 活动测试 fixture 与开发入口改为读取/验证 V2.0.5 身份；历史 V2.0.4 发布文档保留为只读证据。
- 根 README、构建说明和当前文档索引已切换到 V2.0.5；V2.0.4 发布证据与历史变更记录未改写。

## 验证状态（2026-11-06）

- `node scripts/sync-version-metadata.mjs --check`：通过，`V2.0.5 (windows-v2.0.5-release)`。
- `git diff --check`：通过。
- 前端 `npm run typecheck`：通过。
- 前端 `npm run test:node`：`748 passed, 0 failed, 1 skipped`（总 749）。
- 前端 `npm run test:ui`：`130 passed`（26 个文件）。
- 前端 `npm run lint`：`0 errors / 55 existing warnings`。
- 前端 `npm run build:windows`：通过，Vite 转换 `1997 modules`。
- Desktop `go test . ./backend`、`go vet . ./backend`：通过。
- CLI `go test ./...`、`go vet ./...`：通过。
- Worker `npm test`：`5/5` 通过。
- `scripts/dev-check.ps1 -Level Fast`：通过。
- `scripts/dev-check.ps1 -Level Batch`：通过，包含离线 `local-smoke-check`；Mock health/models/responses/images/edit/optimize 均通过。
- `scripts/dev-setup.ps1`：通过；未创建本地或远程 release tag。
- 提交后工作树：clean；分支无 upstream，`origin` 保持只读参考。

所有验证使用离线 Mock；未调用真实或付费文本、反推或生图 API。

## 边界

未修改 V2.0.4 正式标签、Release 和附件、远程 `main`、V2.0.3、macOS、Android、Photoshop 插件或独立 `FHL-PS-Bridge-Contract`。未读取、迁移或打包本机凭据、用户数据、WebView、图片、PSD、历史、任务或日志。

## 下一入口

基线门禁全部通过后，下一批从用户明确指定的 V2.0.5 功能或修复开始；每批先写 `docs/changes/` 记录，再实施和验证。
