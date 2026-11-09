# 使用与上游配置

## 首次启动

首次启动会自动打开「上游配置」。也可以之后从设置里重新打开。普通 Profile 使用以下字段；桌面 FHL 的专用文本 API 和 Images 连续池按下一节分别配置。

需要填写:

1. API 形态:Responses API 或 Images API。
2. BASE_URL:你自己的 OpenAI 兼容中转站地址。
3. API Key。
4. 文本模型 ID：普通 Responses Profile 的文本能力使用；FHL 专用文本区单独选择文本模型。
5. 图像模型 ID:两种 API 形态都会用到，默认兼容模型为 `gpt-image-2`。FHL Images 的生图模型应在配置区通过目录按钮选择，不要把 `gpt-image-2.5` 当作可调用模型。
6. 测试连接:保存前建议先点一次。

本应用不内置任何默认上游，也不会向除你配置的 BASE_URL 以外的生成服务发请求。

## 一键配置

设置页和「上游配置」里提供一键配置入口：

- FHL：文本 API 与 Images 连续池分开配置和测试；Images Key 不会被 AI 优化或图片反推复用。
- APIMart：先选择 `已有 API` 或 `获取 API`。已有 Key 时会切到 APIMart 异步 profile，并移动到 API Key 输入位置。
- RH：先选择 `已有 API` 或 `获取 API`。已有 API 时默认使用本地桥接地址 `http://127.0.0.1:8117`，并创建 `RH-1 全能图像2`、`RH-1 全能图像G2` 两套配置。获取 API 会打开并复制完整 RunningHub 链接。

RH 的 API Key 真源在 8117 桥接模块里，不走桌面版常规 keyring。桌面版只负责代填桥接地址、代写桥接 Key、创建 profile 和验证能力矩阵。

## FHL 桌面专用配置

桌面配置窗口在 10 个 Images 槽上方提供独立的 `FHL 文本 API`：

- 文本区使用 FHL Responses，默认模型为 `gpt-5.6-sol`，可切换 `gpt-5.5` 或输入自定义模型 ID，服务 `AI 优化` 与图片反推。
- 没有已保存模型设置时统一默认使用 `gpt-5.6-sol`，无论是否已有 FHL 文本 Key；用户已保存的模型选择不会被覆盖。模型选择保存到当前桌面 namespace 的本地设置，不写入 Keyring。
- 输入或保存文本 Key 后，可手动点击 `获取模型` 从 FHL `/v1/models` 读取当前 Key 可见的模型。输入框中的新 Key 只用于本次获取，不会提前保存；模型列表只保留到当前配置窗口关闭。
- 获取后会显示上游返回的有效模型；当前已保存模型即使不在新列表中也不会被替换。列表中出现模型不代表它一定支持图片反推或提示词优化，仍需使用 `保存并测试文本 API` 验证 `/v1/responses`。
- 模型兼容性由 FHL 上游测试结果决定；软件不会因为失败静默替换模型。自定义模型 ID 必须为 `1–128` 个字符且不能包含控制字符。
- 文本 Key 只保存到系统安全存储；界面只保存是否配置、脱敏提示和测试状态，不回填明文。
- `保存并测试文本 API` 只测试文本响应，不触发生图，也不测试 Images 池。
- Images 区固定显示 10 个独立 Key 槽，`保存并测试 Images 池` 只验证生图 Key。
- 文本模型和生图模型是两个独立目录。点击“拉取文本模型”只使用 FHL 文本 API 凭据；点击“拉取生图模型”只使用当前活动 Images 槽位的凭据和 Base URL 请求 `/v1/models`。两者不会互相回退或复用 Key。
- 生图目录会清洗空值、控制字符、超长 ID 和精确重复项，并只保留供应商确认的三个精确 ID：`gpt-image-2`、`gpt-image-2.5-flare`、`gpt-image-2.5-sunburst`。这些 ID 还必须实际出现在当前 provider 的 `/v1/models` 返回中；其他文本、嵌入、语音、审核或图像模型不会进入下拉框，`gpt-image-2.5` 永远不会进入可选项。
- 首次升级到 V2.0.5 后，旧 profile 因没有目录验证时间而不能提交 FHL 生图。请先成功拉取目录，再明确选择一个模型。目录只保存规范化 Base URL、模型能力、中文说明和拉取时间，不保存 Key、Token 或原始响应。Key、Base URL、provider 或模型变化后需重新拉取。
- 刷新失败会保留上一次成功目录；如果已选模型不再出现在新目录中，软件保留旧值作为迁移证据但不放进下拉选项，也不允许调用。失败不会静默换模型或 provider。
- 每 API 并发可设为 `1–5/API`；总容量是所有已启用 Key 的有效容量之和。例如 10 个 Key 选择 `4/API` 时总上限为 40。
- 普通单图生成固定使用第一个已启用 FHL Images API；批量任务按 API1→API10 轮询，并为每张图保存独立任务 ID、API 来源和结果。

设置中的 API 凭据库只展示脱敏状态。“一键清空 API”会真实删除当前及兼容命名空间、系统凭据和本地配置副本，临时电脑使用时应确认不再需要这些凭据后再执行。

## API 形态怎么选

### Responses API

调用 `/v1/responses`，通过模型内置的 `image_generation` 工具触发图像生成，SSE 流式接收事件。

适合:

- 图像推理容易超过 100 秒。
- 上游在 Cloudflare / Nginx 后面，常见 524/504。
- 你的 key 有所选文本模型的权限，例如默认的 `gpt-5.6-sol` 或兼容的 `gpt-5.5`。

特点:

- SSE 事件会持续到达，网关更不容易把连接判定为空闲。
- 本地有 3 次自动重试和 15 秒 backoff。
- 如果 final image 未拿到但已经收到 `partial_image_b64`，会尽量保存最后一个部分结果。
- 生成请求默认要求上游按原始 prompt 传给图像工具，不再提供提示词改写开关。细节见 [no-prompt-revision](./no-prompt-revision/README.md)。

### Images API

调用标准图像接口:

- `/v1/images/generations`:文生图。
- `/v1/images/edits`:图生图，multipart 上传。

适合:

- 上游不支持 Responses API。
- key 只绑定 image 分组。
- 只需要最大兼容性。

限制:

- 一次性 JSON 响应，没有 SSE 保活。
- 长推理在 Cloudflare 后面仍有 524/504 风险。
- 多参考图、seed、negative prompt 是否生效取决于上游兼容实现。

## 参数策略

在上游 profile 中可以选择请求策略:

| 策略 | 行为 |
|---|---|
| OpenAI 标准 | 默认策略，只发送 OpenAI 官方公开字段，适合 OpenAI 直连或严格兼容实现。 |
| 兼容中转扩展 | 额外发送 relay 常见扩展字段，例如 seed / negative_prompt，适合明确知道上游支持这些字段的场景。 |

字段映射:

- Responses 模式:
  - `mask` 走 `input_image_mask`。
  - `seed` / `negative_prompt` 只在兼容中转扩展策略下附带发送。
- Images Edits 模式:
  - `mask` 作为 multipart file。
  - `seed` / `negative_prompt` 只在兼容中转扩展策略下附带发送。
  - 多参考图按界面顺序重复使用 multipart `image` 字段发送，不使用 `image[]`；上游仍需实际支持多图编辑。

## 基本流程

文生图:

1. 选择「文生图」。
2. 输入 prompt。
3. 选择比例、质量、输出格式、风格。
4. 根据需要设置 seed 或 negative prompt。
5. 点击「生成」，或使用 `Cmd+Enter` / `Ctrl+Enter`。

### 选择普通图像或透明 PNG

在 Windows、macOS 或浏览器桌面的生图主参数区选择“普通图像”或“透明 PNG”：

- 普通图像保持 V2.0.4 请求字段，不发送 `background`；输出格式仍可按需选择 PNG、JPEG 或 WebP。
- 透明 PNG 只对已验证的 `gpt-image-2.5-flare` 和 `gpt-image-2.5-sunburst` 开放。切换后输出格式锁定为 PNG，并要求最终结果含真实 Alpha；应用会在保存前拒绝 RGB、全不透明、全透明或绘制棋盘格的结果。
- 透明模式不会改写你输入的 prompt，只在实际 Images/Responses 请求中追加一次固定透明背景指令。切换到不支持的模型、APIMart、RunningHub、Android 或 Photoshop Bridge 时会明确回到普通图像，不会偷偷换模型。
- 任务入队时会冻结模型、provider、API 形态、背景模式和 PNG 设置；重试沿用这份快照。
- 未完成生图模型验证、当前模型不支持透明输出或使用非 FHL Images/Responses provider 时，“透明 PNG”会保留在原位置但显示为灰色禁用，并在控件下方说明原因。

图生图:

1. 拖入本地图片、粘贴剪贴板图片，或点击添加图片。
2. 切换到「图生图」。
3. 输入修改要求。
4. 如需蒙版，在画板里切换到蒙版工具绘制。
5. 点击「生成」。

生成成功后，toast 会提供查看详情入口；详情抽屉里可以查看图片预览、全部参数、原始 prompt、优化后 prompt、保存路径与 raw 响应路径。

透明结果若校验失败，会显示 `invalid_transparent_output`，不会写入成功历史；可查看脱敏诊断路径，但不会在界面或日志中显示 API Key、Bearer Token 或本机配置内容。

## 360 工作台

左侧「模式」模块下方有 `360 工作台`入口。它用于生成、导入、查看、重新打镜头和贴回 2:1 全景图。

常用流程：

1. 点击 `360 工作台`。
2. 选择 `生成 360 全景图`，或导入外部全景图。
3. 进入 360 查看器后调整镜头方向、FOV、比例和输出尺寸。
4. 导出镜头图后进入图生图编辑。
5. 编辑完成后，在大图预览右上角点击 `手动贴回`，或用 `导入贴回`导入外部替换图。
6. 在手动贴回弹窗里做对齐、蒙版和色彩调整，确认后生成新的 2:1 全景图。

详细说明见 [360 工作台与全景贴回](./panorama-360.md)。

## 结果重新同步

当任务在上游后台成功，但桌面版前端没有收到最终图片时，可使用重新同步：

- RH 失败卡片或失败日志中显示 `重新同步 RH 结果`。
- APIMart 失败卡片或失败日志中显示 `重新同步 APIMart 结果`。

重新同步成功后会把图片写入历史、更新批次任务状态，并尽量保持当前批次预览不被切到单图预览。

## 输出与历史

- Portable 桌面 GUI 默认把图片保存到包内 `output\images`，原始响应保存到 `output\log`。
- Portable CLI/Codex 默认输出到包内 `output`；源码工作流可通过 `IMAGE_STUDIO_PUBLIC_ROOT` 显式指定同样的数据根目录。
- CLI 可用 `--background-mode standard|transparent`（或 `IMAGE_STUDIO_BACKGROUND_MODE`）同步工作区背景模式。CLI 只接受 GUI 已验证且目录 Base URL、验证时间一致的生图模型；`--image-model` 不一致时直接拒绝，不负责发现、替换或切换模型。`--status --json` 会返回 `validatedAt` 和 `backgroundMode`，生成结果保留旧字段并增加 `alpha`、`errorCode`、`errorMessage`。
- 历史元数据保存在 WebView 的 IndexedDB；V2.0.3 不再自动删除超过 120 条的旧历史，并按 48 条分页读取。
- 批量网格和历史相册使用缩略图及虚拟滚动，双击大图、编辑、复制或导出时才读取原图。
- 历史可以导出为 JSON，也可以重新导入。

具体路径见 [troubleshooting.md](./troubleshooting.md)。
