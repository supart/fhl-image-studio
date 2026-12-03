# FHL Image Studio 方汤圆修改版 macOS V2.0.6

> 开源致谢：Image-Studio 原作者 RoseKhlifa
>
> 原项目地址：https://github.com/RoseKhlifa/Image-Studio
>
> 方汤圆修改版项目地址：https://github.com/supart/fhl-image-studio

FHL Image Studio 方汤圆修改版是基于 Image-Studio 的独立修改发行版，面向桌面端图片生成、图生图、编辑和提示词工作流。macOS `V2.0.6` 使用 FHL 的新 API 地址 `https://www.007.team`。项目采用 AGPLv3，首次安装请配置自己的 API Key。安装和覆盖升级步骤见 [macOS 中文安装说明](./README_MACOS.md)。

本项目与上游原项目无隶属、背书或维护关系。请在二次分发、公开部署或网络服务使用时遵守 AGPLv3 的源码提供义务。

## 主要功能

- 文生图、图生图、编辑模式，支持多参考图。
- 提示词模块：复制、清空、模板/历史、基础 AI 优化、指令改写提示词。
- 反推提示词：导入图片后上传给支持视觉输入的文本模型，返回中文文生图 prompt。
- FHL 文本与生图凭据彻底分离：独立 Responses 文本 API（新安装默认 `gpt-5.6-sol`，兼容 `gpt-5.5` 和自定义模型）服务于 AI 优化和图片反推，Images Key 不参与文本请求。
- FHL Images 连续池：固定 10 个独立 Key 槽，按每 API `1–5` 并发计算总容量，批量任务保留独立任务、API 来源、取消和结果。
- FHL 生图模型：使用 Images Key 手动拉取模型并全局选择上游返回的任意非空模型 ID；`gpt-image-2` 系列动态高亮，其他模型仍可点击，10 个槽共享选择结果。
- 透明 PNG：背景选择永久显示；精确 Image 2 保持普通图像模式，带版本号或后缀的 GPT Image 2.x 模型（包括 2.5、2.6 及未来模型）可选择透明 PNG，其他模型禁用透明；透明结果必须通过真实 Alpha 像素校验。
- 工作区：多标签工作区分别保存 prompt、参数、源图、当前结果和运行状态。
- 历史记录：本地 IndexedDB 保存，支持搜索、筛选、复用参数、设置源图和导入导出。
- 大批量预览：结果网格、历史相册和批量输入队列使用虚拟滚动；列表加载 AVIF 缩略图，打开大图时才读取原图。
- 画布：缩放、拖动、蒙版、标注、裁剪/旋转/翻转、对比查看。
- 360 工作台：支持 2:1 全景生成、外部全景导入、重新打镜头、输出管理、手动贴回、外部替换图贴回和精细蒙版贴图。
- 参数：比例、尺寸、质量、输出格式、出图张数、seed、negative prompt、风格模板。
- 上游配置：支持 FHL、APIMart、RH 以及 OpenAI 兼容 Responses API / Images API 路径；桌面端 API Key 走系统安全存储，RH Key 可写入本地 8117 桥接模块。
- API 凭据库：集中查看脱敏状态并提供一键真实清空，清理当前及兼容命名空间、系统凭据和本地配置副本。
- Photoshop 扩展兼容：桌面进程提供仅回环访问的单任务 Bridge，支持独立销售和交付的 UXP 插件读取选区/图层参考并把结果回写 Photoshop；插件不在桌面版 GitHub、源码包或 Portable 中分发。
- 4K/画布优化：默认优先使用轻量预览源渲染，保留原图用于保存、分享和后续编辑。
- 开源交付：GitHub 源码是项目主体，Portable ZIP 是唯一预编译 Windows 免安装包，不维护额外安装器。

## 目录结构

```text
.
├── image-studio/          # Wails 桌面应用：Go 后端 + React/TypeScript 前端
├── go-cli/                # FHL 图像生成 CLI 与共享客户端
├── shared/                # 前端/CLI 共享内核
├── cloudflare-worker/     # 可选中转 Worker
├── config/                # 示例配置，仅保留 .example
├── scripts/               # 构建、验证、封包和合规扫描脚本
├── docs/                  # 文档中心、专题说明与按日期变更记录
├── LICENSES/              # 上游历史许可证记录
├── LICENSE                # AGPLv3
├── NOTICE.md              # 来源与致谢
├── COMPLIANCE.md          # 合规说明
├── CHANGELOG.md           # 版本更新记录
└── 顶部推广信息.txt       # Windows 顶栏可选推广文字
```

Photoshop UXP 插件是与桌面版、安卓版并列的独立销售项目。它只通过本机 Bridge v1 接口调用桌面端，不参与桌面编译和打包。插件源码、CCX、安装工具和销售交付物不进入本桌面版 GitHub、源码归档或 Portable ZIP。桌面仓库只维护 Bridge 实现、合同测试和兼容记录，详见 [Photoshop 插件兼容说明](./docs/photoshop-plugin-compatibility.md)。

## 文档入口

完整文档导航和归档规则见 [docs/README.md](./docs/README.md)。常用入口：

- [使用与上游配置](./docs/usage.md)
- [功能说明](./docs/features.md)
- [数据位置与故障排除](./docs/troubleshooting.md)
- [构建与发布](./docs/build.md)
- [开发工作流](./docs/development-workflow.md)
- [macOS V2.0.6 地址迁移说明](./docs/changes/2026-12-03-macos-v2.0.6-fhl-endpoint.md)
- [macOS V2.0.6 中文发布说明](./RELEASE_NOTES_MACOS_V2.0.6.md)
- [项目结构](./docs/project-structure.md)
- [V2.0.4 开发发布说明](./RELEASE_NOTES_DESKTOP_V2.0.4.md)
- [macOS V2.0.5 发布说明](./RELEASE_NOTES_MACOS_V2.0.5.md)
- [macOS V2.0.5.1 发布说明](./RELEASE_NOTES_MACOS_V2.0.5.1.md)
- [V2.0.3 历史发布说明](./RELEASE_NOTES_DESKTOP_V2.0.3.md)
- [V2.0.3 历史验收报告](./V2.0.3_ACCEPTANCE_REPORT.md)

单批实现和排错过程记录在 [`docs/changes/`](./docs/changes/)；`PROJECT_CONTEXT.md` 只用于当前开发断点和接手恢复，不作为长期产品说明。

本地 Git、分层检查、批次记录和里程碑归档遵循 [开发工作流](./docs/development-workflow.md)。历史版本目录保持只读。

## 运行源码版

要求：

- Node.js 18 或 20+
- Go 1.25+
- Wails CLI v2.12+，用于桌面构建

Windows 预览：

```powershell
.\start-ui.cmd
```

### Windows 顶栏推广信息

源码根目录的 `顶部推广信息.txt` 控制 Windows 顶栏的群公告、复制群号和注册链接。编辑后刷新开发页面或重启桌面软件生效；删除某个字段会隐藏对应项目，清空或删除整个文件会完整隐藏推广区。Portable 中该文件与 EXE 同级，软件不会在文件缺失时补回默认文案。

### 桌面 E2E 测试模式

用于让 Codex 浏览器或普通浏览器接管打包后的桌面 UI，回归参考图双击、比例选择、API 配置弹窗、360 工作台等流程。

常用启动命令：

```cmd
scripts\start-desktop-e2e.cmd
```

只启动浏览器镜像、不打开桌面窗口：

```cmd
"image-studio\build\bin\FHL Studio 方汤圆版 V2.0.5.exe" --e2e-only --e2e-port 9230
```

启动后打开：

```text
http://127.0.0.1:9230/
```

详细说明见 [docs/desktop-e2e-test-mode.md](./docs/desktop-e2e-test-mode.md)。

Windows Portable 免安装包（唯一预编译 Windows 发行形态）：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\package-windows-portable.ps1
```

生成后的用户包使用带当前版本号的 `一键启动FHL Studio V2.0.5.cmd` 启动，不依赖 Node、Vite 或 5173 预览服务。生成内容默认保存在便携包内的 `output/`，导入图在 `input/`，中间文件在 `intermediate/`，日志在 `output/log/`。

发布源码暂存：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\prepare-release-source.ps1
```

这个脚本会复制一份干净源码树用于 GitHub 发布，保留当前架构目录和占位文件，但排除 `cli.env.local`、`config/webview/`、生成图片、日志、缓存和 EXE。

### CLI

包根 `image-cli.cmd` 是手动 CLI 的固定入口，会调用 `runtime\cli\gptcodex-image.exe`。源码目录和 Portable 都默认读写各自包根的 `input/`、`output/`、`output/log/`、`intermediate/` 与 `config/cli.env.local`，不依赖注册表或系统安装目录。

```powershell
.\image-cli.cmd --status --json
```

`--status --json` 只读返回当前包版本、活动 API、模型、尺寸与目录状态；API Key 只显示是否已配置，不会打印明文。

旧版 `fhl-image-studio-*` Codex Skill 已弃用，V2.0.5 源码包和 Portable 均不再提供或安装该 Skill。桌面端、Photoshop 插件和手动 CLI 不受影响。

前端检查：

```powershell
cd .\image-studio\frontend
npm ci
npm test
npm run build
```

Wails 桌面构建：

```powershell
cd .\image-studio
wails build
```

发布安全检查：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-compliance-package.ps1 -Root .
```

CI 会在 GitHub Actions 中分别执行版本一致性、Go、前端和发布安全检查。Windows Portable 的正式发布只接受清单指定的 `windows-v2.0.5-release` 标签；macOS 使用独立 `codex/macos-v2.0.5-release` 候选分支和精确注解标签 `v2.0.5`，生成 Universal DMG、对应源码 ZIP 与 `SHA256SUMS.txt`。两个流程互不覆盖，macOS 发布也不会修改其他平台的 Latest 状态。Mac 安装与 Gatekeeper 说明见 [README_MACOS.md](./README_MACOS.md)。

## API 配置

本仓库不包含任何可用 API Key。桌面端 FHL 配置分为两个互不复用的区域：

- `FHL 文本 API`：使用 Responses，只服务 AI 优化和图片反推；新安装默认 `gpt-5.6-sol`，可切换 `gpt-5.5` 或自定义模型。
- `FHL Images 连续池`：固定 10 个独立生图 Key 槽，只服务文生图、图生图和批量任务；先用任一已保存的 Images Key 拉取模型，再全局选择生图模型。

普通 Profile、APIMart 或其他兼容上游按需要填写：

- Base URL
- API Key
- 文本模型 ID
- 图片模型 ID
- Responses API 或 Images API 模式

一键配置入口：

- FHL：文本 Key 与 10 个 Images Key 分别保存并分别测试，不创建共用 Key 的普通 profile。
- APIMart：可选择已有 API 或获取 API，已有 Key 时切到 APIMart 异步 profile。
- RH：可选择已有 API 或获取 API，已有 API 时默认使用 `http://127.0.0.1:8117` 桥接地址并创建 `RH-1 全能图像2`、`RH-1 全能图像G2` 两套 profile。

桌面端会尽量使用系统安全存储保存 API Key。示例配置只保留 `.example` 文件，真实配置请放在本机私有路径，切勿提交到 GitHub。

## 发布源码不包含

本次发布源码和便携包准备流程会排除：

- `input/`、`output/`、`intermediate/`
- `output/log/`
- `node_modules/`
- `image-studio/frontend/dist/`
- `image-studio/build/bin/`
- `.local/`、`*.local`、`*.local.json`
- `cli.env.local`、`fhl-api.local.json`
- 测试生成图、运行日志、浏览器任务日志、API Key、本机缓存

## 合规

- 发布协议：GNU Affero General Public License v3.0
- 上游来源：RoseKhlifa/Image-Studio
- 修改版地址：supart/fhl-image-studio
- 无内置 API Key
- 无内置用户图片、测试图、运行日志或个人配置

详细说明见 [COMPLIANCE.md](./COMPLIANCE.md) 和 [NOTICE.md](./NOTICE.md)。
