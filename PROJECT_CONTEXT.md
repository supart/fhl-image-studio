# FHL Studio Windows V2.0.5 发布候选交接

## 2026-11-10 GPT Image 2.x 目录扩展

- 今日同步了 GPT Image 2.x 动态目录改动：保留 provider 返回的精确 `gpt-image-2`、`gpt-image-2.x` 及合法后缀变体。
- provider 返回但当前不可调用的模型继续显示为灰色禁用项，并标明脱敏原因；裸 `gpt-image-2.5` 明确标记为不可调用的模糊别名。
- 精确 GPT Image 2.5、2.6 及更高次版本在能力允许时支持透明 PNG；`gpt-image-2` 保持普通输出和旧绿幕兼容流程。
- 今日候选必须从包含本批改动的新发布提交重新构建；昨天的 `20261109` ZIP 不代表当前最新代码。

## 当前发布基线

- 发布工作树：`V2.0.5-开发版\桌面V2.0.5-发布候选工作树\源码`。
- 分支：`release/windows-v2.0.5`；起点：`472c9a682906799af678095a1ff338a3727c419e`。
- 原开发工作树和 `127.0.0.1:5173` 保持运行，本发布批次不停止或改写该环境。
- 起始提交：`f429b31a7360cd1561a1a3efc40c24a388053c06`。
- 功能实施前 HEAD：`8aed2fa5a827bd940a9ceaac21e1c7a501659e20`。
- 上游正式基线：`release/windows-v2.0.4`；正式标签 `windows-v2.0.4-release` 指向 `66b96dbc5f4ec9d395072c381404444016943dfe`。
- `product-version.json`：`2.0.5 / V2.0.5 / windows-v2.0.5-release`。
- 当前状态：GPT Image 2.x 目录扩展与透明 PNG 功能已实现，用户已确认手动测试无异常；2026-11-10 本地候选附件已从 `7190ddb` 完整重建并完成脱敏、结构和独立解压复核。
- 升级总记录：`docs/changes/2026-11-07-v2.0.4-to-v2.0.5-upgrade-record.md`；GitHub 材料：`docs/V2.0.5_GITHUB_UPDATE_MATERIALS.md`；验收报告：`V2.0.5_ACCEPTANCE_REPORT.md`。

## 2026-11-07 真实 provider 验收断点

- 修复开发 Vite 代理写入 `config/cli.env.local` 时遗漏 `IMAGE_STUDIO_BACKGROUND_MODE`、`IMAGE_STUDIO_IMAGE_MODEL_VALIDATED_AT` 和 `IMAGE_STUDIO_IMAGE_MODEL_CATALOG_BASE_URL` 的问题；否则 UI 显示已验证但 CLI 任务会报 `image_model_not_validated`。
- `npm run typecheck`、前端完整 Node 测试（771 passed / 0 failed / 1 skipped）和 `git diff --check` 通过。
- 已通过当前 FHL Images 配置和 provider 返回的 17 个精确 ID 开始真实单图测试，固定提示词为“生成钓鱼的老虎”（界面实际完整提示词为一只老虎坐在湖边，认真用鱼竿钓鱼，清晰主体，湖面与山林背景，日间自然光，高质量插画。），普通 PNG 模式。
- 已完成并记录：`gemini-3-pro-image-preview`（provider 400，requires an image model）、`gemini-3.1-flash-image-preview`（同类 400）、`gpt-4o-image`（同类 400）、`gpt-4o-image-vip`（同类 400）、`gpt-image`（无可用 gpt-5.5 channel）、`gpt-image-1`（Service temporarily unavailable）、`gpt-image-1-vip`（Service temporarily unavailable，最终等待后确认）、`gpt-image-1.5`（Service temporarily unavailable）、`gpt-image-2`（成功，已保存钓鱼老虎 PNG）、`gpt-image-2-adobe`（Service temporarily unavailable）、`gpt-image-2-pro`（Service temporarily unavailable）。
- 已完成：`gpt-image-2-pro-vip`、`gpt-image-2-vip`（均 `Service temporarily unavailable`）、`gpt-image-2.5-flare`（成功）、`gpt-image-2.5-sunburst`（成功）、`sora_image`（provider 400，requires an image model）、`sora_image-vip`（同类 400）。目录返回的 17 个精确 ID 已全部做过一次真实 Images API 生成尝试。
- 当前配置已恢复到真实成功的 `gpt-image-2.5-flare`，背景模式为 `standard`；本轮未做透明模式对比，以保持所有模型测试条件一致。成功 PNG 位于 `output/20261107-135408-105-一只老虎坐在湖边认真.png`（gpt-image-2）和 `output/20261107-144026-191-一只老虎坐在湖边认真.png`（gpt-image-2.5-flare）。
- 真实调用仅使用 FHL Images 当前配置，不读取或输出密钥，不切换 provider 或模型；正式发布、推送和标签仍未执行。

## 本批实现

- 独立 FHL Images 模型目录：当前活动 Images 槽位使用自己的 Key/Base URL 请求 `/v1/models`；产品目录只保留供应商确认的 `gpt-image-2`、`gpt-image-2.5-flare`、`gpt-image-2.5-sunburst`，并要求这些精确 ID 实际由 provider 返回；清洗、过滤、精确去重并屏蔽模糊 `gpt-image-2.5`。
- 生图模型配置与文本模型配置完全分离；选择后事务更新十槽，Key/Base URL/provider/model 变化清除验证。
- Windows、macOS 和浏览器桌面主创作参数区统一提供“普通图像 / 透明 PNG”分段入口；不支持时保留灰色禁用项并显示原因，高级参数区共享同一状态和 PNG 锁定规则。
- 透明分段入口已按参考设计移动到左侧“模式”卡片，位于文生图/图生图按钮上方；创作参数区不再重复显示。
- V2.0.4 profile 升级后必须成功拉取目录并明确选择模型；目录只存安全元数据、能力、说明和时间戳。
- 工作区新增 `standard | transparent`；透明仅开放给已验证的 Flare/Sunburst，强制 PNG，提示后缀只追加一次。
- Images generation/edit 与 Responses tool 分别发送透明字段；普通模式保持 V2.0.4 payload，多图继续重复 multipart `image`。
- 模型、provider、API 形态、背景模式和 PNG 冻结进任务/历史/重试快照，不静默切换。
- 最终 PNG 在保存前校验签名、解码、可见像素和真实 Alpha，失败码为 `invalid_transparent_output`。
- CLI 增加背景模式、目录验证字段、模型一致性门禁及状态/结果 JSON 扩展。

详细记录：`docs/changes/2026-11-06-windows-v2.0.5-gpt-image-2.5.md`。

## 最终验证记录（2026-11-07）

已通过：

- `node scripts/sync-version-metadata.mjs --check`。
- `git diff --check`。
- `scripts\dev-check.ps1 -Level Fast`：通过。
- `scripts\dev-check.ps1 -Level Batch`：通过，包含离线 local smoke（models、responses、images generation、images edit、optimize）。
- Desktop `go test . ./backend`、`go vet . ./backend`。
- CLI `go test ./...`、`go vet ./...`。
- 前端 `npm run typecheck`。
- 前端 `npm run test:node`：`771 passed / 0 failed / 1 skipped`。
- 前端 `npm run test:ui`：`138 passed`（28 个文件，含输出背景控件禁用/可用回归）。
- 前端 `npm run lint`：`0 errors / 55 existing warnings`。
- 前端 `npm run build:windows`：通过，Vite 转换 `2002 modules`。
- Worker `npm test`：`5/5` 通过。
- 2026-11-07 透明入口收口后的完整门禁再次通过：`npm run test:node` `771 passed / 0 failed / 1 skipped`、`npm run test:ui` `138 passed`（28 个文件）、Desktop/CLI Go test 与 vet、Worker `5/5`、`scripts\dev-check.ps1 -Level Fast` 与 `-Level Batch`；Batch local smoke 仍仅使用离线 Mock。

- 桌面/紧凑窗口布局：本机 Vite `http://127.0.0.1:5180/` 使用浏览器自动化检查；桌面 `1280x800` 与紧凑 `390x844` 均确认文本模型行、生图模型行、两个独立拉取按钮和“普通图像/透明 PNG”控件存在，未发现控件重叠或文本截断。Playwright 未安装，未联网安装依赖。
- 2026-11-07 按用户参考图复核：浏览器模式卡片顺序为“输出背景”分段按钮、文生图/图生图、360 工作台；未在创作参数区发现重复背景按钮。
- 自动化测试和 smoke 均使用离线 Mock；真实 provider 调用仅限本记录中的 17 个用户明确授权的 Images API 单图验收任务。

## 兼容与边界

- 默认无 API、无活动 Profile；默认文本模型仍为 `gpt-5.6-sol`。
- Credential Manager、Photoshop Bridge v1、`/health`、`/session`、`/profile`、capabilities、Portable 六字段文件、Windows 数据目录、局部重绘/贴回保持不变。
- 未修改 V2.0.4 正式目录、标签、Release 或附件，未修改远程 `main`、V2.0.3/2.0.3.1、独立 macOS 项目或既有 DMG、Android、Photoshop 插件、独立 `FHL-PS-Bridge-Contract` 或 Adobe 旁载目录；本工作树只在共享桌面 UI 中补齐 macOS 布局入口，不涉及 iOS 工程。
- 未读取、迁移或打包本机 API Key、Token、Credential Manager、WebView、用户图片、PSD、历史、任务或日志；本次收口验证未调用真实或付费 API。此前用户明确授权的 17 个 provider 模型单图测试仅保留脱敏结果记录，见上方真实 provider 验收断点。

## 后续入口

- Android 对等升级：使用阶段升级记录第 5 节作为交接入口，在 Android 独立工作树中实施，不修改本 Windows 工作树的 Android 以外项目。
- 真实 provider 的非付费、明确授权兼容验收与每槽权限差异验证。
- `xhigh/max`、`complexity`、SVG/GIF、每槽独立模型选择、Image 2 原生 Alpha。
- 正式 Portable、发布标签和 GitHub Release 必须等待用户另行授权。

## 2026-11-09 Windows V2.0.5 收口批次

- 目的：从功能实施前提交 `8aed2fa5a827bd940a9ceaac21e1c7a501659e20` 恢复未提交的 GPT Image 2.5 与透明 PNG 开发现场，重新执行完整离线门禁、安全检查和差异审核，并在全部通过后建立本地 Git 检查点。
- 允许产生的本地状态：前端、Go 和 Worker 的已忽略构建缓存及 Windows 开发构建输出；不生成正式 Portable、源码 ZIP、标签或 Release。
- 明确不触碰：V2.0.4 正式目录、远程 `main`、macOS/Android/Photoshop 项目、独立 Bridge 契约、本机凭据、WebView、用户图片、PSD、历史、任务和日志。
- API 边界：本批只运行离线 Mock 与本地 fixture，不调用真实或付费 API。
- 恢复点：分支 `codex/windows-v2.0.5-development`，批次开始时 HEAD 仍为 `8aed2fa5a827bd940a9ceaac21e1c7a501659e20`；现有未提交功能改动必须完整保留，不执行 reset、clean、squash 或历史改写。
- 差异审阅发现并修复透明状态边界：模型目录缓存缺失或验证失效时立即从 `transparent` 回退 `standard`，不再只在提交时拦截；新增对应回归测试。
- 重新验证：版本同步、`git diff --check`、Desktop/CLI Go test 与 vet、TypeScript、Node `771 passed / 0 failed / 1 skipped`、UI `138 passed`、lint `0 errors / 55 existing warnings`、Worker `5/5`、Windows build、Fast 与 Batch 检查均通过。
- 安全复核：扫描 106 个变更/新增文件，随机长密钥模式 0 命中；未读取本机凭据文件。本批未发起真实或付费 API 调用。
- 浏览器只读复核：左侧“模式”卡片中的“普通图像 / 透明 PNG”按钮完整可见；未点击生成、模型拉取或凭据控件。
- 本地功能检查点：`d089389`（`feat(windows): add GPT Image 2.5 transparent output`）；提交钩子通过差异格式、版本元数据、工作区与暂存文件安全检查。
- 详细记录：`docs/changes/2026-11-09-windows-v2.0.5-stabilization-checkpoint.md`。

## 2026-11-09 Windows V2.0.5 本地发布候选

- 用户确认当前 Windows V2.0.5 手动测试无异常后，从检查点 `472c9a6` 创建本地分支 `release/windows-v2.0.5` 和独立发布工作树。
- 本批生成 Portable ZIP、Source ZIP、`SHA256SUMS.txt`、正式升级说明、验收报告和 GitHub 更新材料；不推送、不打标签、不创建 Release。
- 只清理发布附件，不读取、删除或迁移当前 Windows 账户的 Credential Manager 数据，不修改开发工作树中的本机 API 配置。
- 公开 CLI 示例恢复无 Key 默认值：文本模型 `gpt-5.6-sol`、普通背景、PNG、2K、标准质量；生图模型验证时间与目录 Base URL 为空。
- 长构建恢复点为包含 `docs/changes/2026-11-09-windows-v2.0.5-local-release-candidate.md` 的发布分支干净提交；候选输出根为 `V2.0.5-开发版\发布候选输出\20261109-windows-v2.0.5-local-candidate`。
- 自动验证和封包只使用离线 Mock 与本地 fixture，不发起模型拉取、文本、反推或生图请求。
- 首次完整 Wails 构建在重新生成 Go 绑定后暴露类型边界：Go `GenerateOptions.imageBackgroundMode` 生成成 `string`，此前手工窄化的绑定被覆盖。修复在 Wails 提交前将值规范化为 `standard | transparent`，并保留生成器真实绑定；typecheck、Node `771/0/1` 和 UI `138/138` 已复验通过，候选附件必须从包含该修复的新提交重新构建。
- `73f286f` 的完整 Wails/CLI 重建和 Portable 封包已成功；随后源码暂存发现 `prepare-release-source.ps1` 为无 BOM UTF-8，Windows PowerShell 5.1 会误解码中文字符串并解析失败。发布工具需转换为带 BOM UTF-8、提交并重跑 Fast/Batch 与全部封包验证后才能形成最终候选。
- `09aed57` 重建与源码暂存成功；Portable 安全扫描、源码目录合规扫描均为 0 问题。源码 ZIP 扫描器将正式文档 `workspace-session-isolation-18a.md` 误报为私有 `session-*` 文件，需把 ZIP 规则收紧为仅匹配路径段开头的 `session-` 文件名，再从新提交重建并复扫全部附件。
- `0ddbda7` 已修复 ZIP 私有会话文件误报；包含本条最终记录的发布分支 HEAD 是唯一候选源。其 Fast/Batch、完整 Wails/CLI 重建、源码暂存、原目录/ZIP/独立解压扫描、默认配置、CLI 只读状态和 Photoshop 六字段检查均须全部通过；最终文件大小、SHA-256 与工具链记录只保存在候选输出目录的 `LOCAL_VERIFICATION_REPORT.md` 和 `SHA256SUMS.txt`，不为写入构建后哈希再次改动源码提交。

## 2026-11-10 Windows V2.0.5 候选刷新完成

- 从 `release/windows-v2.0.5` 的 `7190ddb` 完整重建 Wails Windows x64 EXE、CLI、Portable 目录、Portable ZIP 和 Source ZIP；昨天的 `20261109` 候选未覆盖。
- 候选输出：`V2.0.5-开发版\发布候选输出\20261110-windows-v2.0.5-local-candidate`。
- Portable ZIP SHA-256：`9A3F9E3C73B22D621C2DBC142568C526F68E0E9A549A343EBA486A92B83B1703`。
- Source ZIP SHA-256：`DADF24A71E13F2C71A41E1993CAD060FC94E3523752973A87428B720DDE6DE5D`。
- Portable 根目录、Source 根目录、两个 ZIP 和两个独立解压副本的安全/合规扫描均为 `0 issues`；默认配置无 API、无验证时间、无目录 Base URL，Bridge v1 六字段文件通过检查。
- 本次为源码测试夹具脱敏修复：去掉形似 `sk-...` 的假 Key 文本，Node 当前复验为 `771 passed / 0 failed / 0 skipped`；不涉及业务行为。
- 本批未推送、未创建标签、未创建 GitHub Release，未启动候选 EXE；未调用真实或付费 API。
- 明确未修改 V2.0.4 正式资产、远程 `main`、V2.0.3、Android、macOS、Photoshop 插件、独立 Bridge 契约或 Adobe 旁载目录。
- 详细记录：`docs/changes/2026-11-10-windows-v2.0.5-local-candidate-refresh.md`；附件记录：候选输出目录的 `LOCAL_VERIFICATION_REPORT.md`。
