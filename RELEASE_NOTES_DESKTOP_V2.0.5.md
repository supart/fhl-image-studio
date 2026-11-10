# FHL Image Studio Windows 桌面版 V2.0.5

这是 Windows 10/11 x64 Portable（免安装版）的独立更新。本项目基于 Image-Studio 修改并按 GNU AGPLv3 发布；本次 Windows 更新不覆盖 macOS、Android 或历史 Windows Release。

## 本次升级

- FHL 文本模型和生图模型改为两套独立配置。文本 API 与 Images API 分别使用自己的 Key、Base URL、模型目录和测试流程，不互相回退。
- 新增“拉取生图模型”与独立生图模型下拉框。列表以当前 provider `/v1/models` 为准，保留合法的精确 GPT Image 2 系列 ID；当前不可调用的模型继续显示但灰显并说明原因：
  - `gpt-image-2`：兼容 V2.0 原有工作方式和旧版稳定流程。
  - `gpt-image-2.5-flare`：速度优先，适合批量生成和快速迭代。
  - `gpt-image-2.5-sunburst`：高精度，适合精细编辑、复杂细节和原生透明 PNG。
- `gpt-image-2.6` 及后续合法 `gpt-image-2.x-*` 精确 ID 会按 provider 目录显示；裸 `gpt-image-2.5` 会显示但标记为不可调用的模糊别名。任务失败时不会静默切换模型、provider 或 API 模式。
- 左侧模式区新增“普通图像 / 透明 PNG”切换。透明模式对已验证且可调用的 GPT Image 2.5、2.6 及更高次精确模型开放，并自动锁定 PNG；当前模型不支持时按钮保持可见但灰色禁用。
- 透明请求支持 Images generations、Images edits 和 Responses `image_generation` 工具路径。用户原提示词不被改写，透明背景固定指令只在实际请求中追加一次。
- 透明结果保存前必须通过真实 Alpha 校验。RGB、全不透明、全透明、损坏 PNG 或只绘制棋盘格的图片不会被误判为透明成功结果。
- 文生图、图生图、批处理、历史、重试和任务快照会冻结模型与背景模式；多参考图仍按顺序重复使用 multipart `image` 字段。
- CLI 增加背景模式、模型验证时间和目录 Base URL 同步；CLI 指定模型与 GUI 已验证模型不一致时会明确拒绝。

## 从 V2.0.4 升级

V2.0.4 的配置没有生图模型目录验证时间。升级后，FHL 生图会先要求用户使用当前 Images API 凭据执行“拉取生图模型”，然后明确选择 provider 返回的模型。Images Key、Base URL、活动 provider 或模型发生变化后，需要重新拉取并选择。

`gpt-image-2` 不会自动启用原生 Alpha，仍使用普通输出和既有绿幕兼容流程。透明能力仍受 provider 能力、当前 API 路由和模型可用状态约束。APIMart、RunningHub、Android 和 Photoshop Bridge 不启用本次新增的 Windows GPT Image 2.x 透明模式。

## 安装与使用

1. 下载 `FHL-Image-Studio-Desktop-V2.0.5-Windows-Portable.zip`。
2. 使用 `SHA256SUMS.txt` 校验下载文件。
3. 完整解压 ZIP，双击 `一键启动FHL Studio V2.0.5.cmd`。
4. 在设置中分别配置自己的 FHL 文本 API 和 Images API；拉取生图模型后再明确选择。

Portable 不依赖 Node、Vite、外部浏览器或管理员权限。系统需要 Microsoft Edge WebView2 Runtime，Windows 10/11 通常已预装。

## 发布附件

- `FHL-Image-Studio-Desktop-V2.0.5-Windows-Portable.zip`：Windows x64 免安装版。
- `FHL-Image-Studio-Desktop-V2.0.5-Windows-Source.zip`：与 Windows 发布提交对应的干净源码。
- `SHA256SUMS.txt`：两个 ZIP 的 SHA-256 校验值。

## 默认状态与安全

发布源码和 Portable 不包含 API Key、Bearer Token、Credential Manager 数据、活动 Profile、模型目录缓存、`config/cli.env.local`、WebView、用户图片、PSD、历史、任务、日志或生成输出。

新电脑或新 Windows 账户以无 API、无活动 Profile、文生图、单张、1:1、2K、标准质量、PNG 和普通背景启动；默认文本模型为 `gpt-5.6-sol`。同一 Windows 账户可能识别 Credential Manager 中已有的 FHL Studio 凭据，这是本机升级兼容行为，不表示 ZIP 携带 API。已经启动过的解压目录会生成本机数据，不应重新压缩后作为原始发布包转发。

## 兼容承诺

- Credential Manager 存储语义、Photoshop Bridge v1、`/health`、`/session`、`/profile` 和 capabilities 协商保持不变。
- Portable 对接文件名称、六字段格式和 Windows 数据目录结构保持不变。
- 多图参考、局部重绘裁切、镜头和贴回关系保持兼容。
- Images API 与 Responses API 两条既有路由继续保留。

## 验证结果

- 用户已确认当前 Windows V2.0.5 手动测试无异常。
- 版本同步、`git diff --check`、Desktop/CLI Go test 与 vet、TypeScript、Node、UI、lint、Windows build、Worker、Fast 和 Batch 离线门禁均已通过。
- Node：`771 passed / 0 failed / 1 skipped`；UI：`139 passed`；模型目录/请求能力定向测试：`18 passed`；Worker：`5/5`；lint：`0 errors / 55 existing warnings`。
- 发布候选只执行离线 Mock、结构扫描和本地 fixture，不新增真实或付费 API 调用。

## 已知边界

- 模型是否可见和可用以当前 provider `/v1/models`、账户权限、额度和限流为准。
- 本版不提供 Setup、MSI 或 MSIX 安装器。
- Photoshop UXP 插件、Android 项目和独立 Bridge 契约不随桌面 Release 附件分发。
