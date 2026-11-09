# FHL Image Studio Windows 桌面版 V2.0.5 开发说明

状态：2026-11-06 开发中，尚未发布。

V2.0.5 从 Windows V2.0.4 正式发布分支的发布结果提交 `f429b31a7360cd1561a1a3efc40c24a388053c06` 开始，在独立工作树和 `codex/windows-v2.0.5-development` 分支开发。该文件是发布说明草案，不代表 GitHub Release、Portable ZIP 或源码 ZIP 已生成。

## 本批能力

- FHL 文本模型与生图模型保持两套独立配置。新增“生图模型”下拉框和“拉取生图模型”按钮，目录请求只使用当前活动 Images 槽位的凭据和 Base URL。
- 生图模型只接受当前 provider `/v1/models` 实际返回且在供应商确认白名单内的完整精确 ID；当前产品目录只显示以下三个模型：
  - `gpt-image-2`：兼容 V2.0 工作方式，继续使用原有稳定流程。
  - `gpt-image-2.5-flare`：速度优先，适合批量生成和快速迭代。
  - `gpt-image-2.5-sunburst`：高精度，适合精细编辑、复杂细节和原生透明 PNG。
- 模糊名称 `gpt-image-2.5` 不可选择或调用。目录中没有出现的模型不会被强行显示，失败时也不会静默切换模型、provider 或 API 形态。
- 工作区新增“普通图像 / 透明 PNG”模式。透明模式只对已验证的 Flare 和 Sunburst 开放，固定输出 PNG，并在实际请求中追加一次透明背景指令；普通模式不发送透明背景字段。
- Windows、macOS 和浏览器桌面主创作参数区现在都提供同一组“输出背景”分段按钮；模型未验证、模型不支持或 provider/API 形态不适用时，透明选项保持灰色禁用并说明原因，普通图像仍可正常生成。高级参数中的输出格式与主区共享状态，透明模式不会被改回 JPEG/WebP。
- Images generations、Images edits 和 Responses `image_generation` 工具继续分别使用既有路由。2.5 图像模型不会被用作 Responses 顶层文本模型。
- 透明结果在保存成功历史前必须是可解码 PNG，且同时包含可见像素与非完全不透明像素；RGB、全不透明、全透明和画出来的棋盘格都不会被误判为真实透明。
- CLI 同步背景模式、模型验证时间和目录 Base URL；命令行指定的模型与 GUI 已验证模型不一致时会直接拒绝，不自行发现或替换模型。

## 升级注意

V2.0.4 profile 没有生图模型验证时间。升级到本开发版后，FHL 生图会先被阻止，直到用户使用当前 Images 凭据成功拉取目录并明确选择模型。安全目录不保存 API Key、Token 或 provider 原始响应；Images Key、Base URL、活动 provider 或模型变化后需要重新拉取和选择。

`gpt-image-2` 不会自动启用原生 Alpha，原有绿幕抠图透明流程保持兼容。APIMart、RunningHub、Android 和 Photoshop Bridge 本批不启用新的透明模式。

## 基线承诺

- 初始行为与 V2.0.4 正式版一致，不改变 API Key/Credential Manager 存储语义。
- 默认启动状态为无 API、无活动 Profile，文本模型为 `gpt-5.6-sol`。
- Photoshop Bridge v1、`/health`、`/session`、`/profile`、capabilities 协商和 Portable 对接文件格式保持兼容。
- 多图参考继续重复使用 multipart `image` 字段；局部重绘裁切和贴回关系保持不变。
- Windows Portable 数据目录结构保持不变。

## 当前发布边界

本阶段不推送、不打标签、不创建 GitHub Release，不修改远程 `main`、V2.0.3、独立 macOS 项目或既有 DMG、Android、Photoshop 插件或独立 `FHL-PS-Bridge-Contract`。本工作树仅在共享桌面 UI 中补齐 macOS 布局入口，不涉及 iOS 工程。不读取或打包本机 API Key、Token、Credential Manager、WebView、用户图片、PSD、历史、任务或日志，也不调用真实或付费 API。

## 基线验证

基线验证结果记录在 `PROJECT_CONTEXT.md` 和 `docs/changes/2026-11-06-windows-v2.0.5-development-baseline.md`。GPT Image 2.5 本批的设计与离线测试范围记录在 `docs/changes/2026-11-06-windows-v2.0.5-gpt-image-2.5.md`；总门禁仍以最终收口记录为准。正式发布前必须另行完成版本、功能、Portable 安全、源码脱敏和人工验收。
