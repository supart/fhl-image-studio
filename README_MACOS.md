# FHL Studio V2.0.6 macOS 安装与升级说明

## 系统要求

- macOS 13 或更高版本
- Apple Silicon（arm64）或 Intel（x86_64）Mac
- 本版是 Universal 应用；Apple Silicon 已用于本机运行验收，Intel 切片已完成构建与静态验证，但尚未在 Intel Mac 实机启动

## 下载与校验

普通用户下载 DMG 即可安装。校验和文件用于核对下载完整性，源码 ZIP 供开发者使用。

- `FHL-Image-Studio-Desktop-V2.0.6-macOS-Universal.dmg`
- `FHL-Image-Studio-Desktop-V2.0.6-Source.zip`
- `SHA256SUMS.txt`

将三个文件下载到同一目录后，可以在终端中校验：

```bash
shasum -a 256 -c SHA256SUMS.txt
```

只下载了 DMG 时，运行 `shasum -a 256 FHL-Image-Studio-Desktop-V2.0.6-macOS-Universal.dmg`，与 `SHA256SUMS.txt` 中同名文件的值比较。

## 安装与首次打开

1. 打开 DMG，将 `FHL Studio.app` 拖入 `Applications`。
2. 从“应用程序”打开 `FHL Studio.app`。本版采用 ad-hoc 签名和 hardened runtime，未进行 Apple 公证。
3. 进入应用内的 FHL 配置，保存自己的 Images API Key，点击“拉取模型”并选择上游返回的任意模型。`gpt-image-2` 系列会高亮显示，其他模型仍可点击选择。新安装不会自带可用 API，也不会预选生图模型。

如果 macOS 因无法验证开发者而阻止首次启动，请确认下载来源和校验和，然后在“系统设置 → 隐私与安全性”找到刚被阻止的 FHL Studio，点“仍要打开”并按提示确认。详见 [Apple 关于在 Mac 上安全地打开 App 的说明](https://support.apple.com/zh-cn/102445)。

## 从旧版升级

退出旧版本，再将新版拖入 `Applications`，出现提示时选择“替换”。首次启动会将旧官方 Images/Responses 配置中的 API 地址更新为 `https://www.007.team`，保留已选模型、槽位和凭据关联。以下用户数据保留在本机：

- `~/Pictures/FHL Studio` 中的图片与输出
- `~/Library/Application Support/fhl-studio` 中的应用配置和工作数据
- `~/Library/Logs/FHL Studio` 中的日志
- macOS Keychain 中由用户保存的 API 凭据

因此，同一 macOS 账户升级后可能继续读取该账户原有的配置、历史和 Keychain 凭据。这不表示 DMG 内含这些数据；在新 Mac 或新用户账户中启动时，应用会保持默认未配置状态。

## V2.0.6 重点

- 生图、编辑、模型拉取、提示词优化和图片反推统一使用新的 FHL API 地址。
- 在已有账户上升级可沿用 Key 和自选模型。自定义中转、注册及推广链接继续使用原地址。

## 发布包边界

DMG 只包含 `FHL Studio.app`、Applications 快捷入口和本说明。正式发布资产不包含：

- API Key、访问令牌、Keychain 数据或真实账号配置
- 用户生成图片、测试图片、导入图片或历史记录
- 运行日志、raw 响应、WebKit 数据或本机设置
- `node_modules`、前端 `dist`、`build/bin`、缓存或临时运行目录
- 已弃用的独立 CLI 或 Codex Skill 安装器

应用运行后会在当前用户目录中创建自己的配置、输出、日志和 WebView 数据；不要把已经运行过的本机目录重新打包分发。

## 已知限制

- 当前版本未进行 Apple 公证，首次打开存在 Gatekeeper 提示。
- Intel x86_64 切片尚未在 Intel Mac 实机启动验证。
- 不提供 Mac App Store 包或自动更新。
- Photoshop UXP 插件是独立交付物，不包含在本次 macOS Release 资产中。
- FHL Images、FHL Responses、APIMart 和 RunningHub 的可用性、额度及限流由各自上游服务决定。

## 开源

与 DMG 对应的源码包为 `FHL-Image-Studio-Desktop-V2.0.6-Source.zip`，包含中文发布说明 `RELEASE_NOTES_MACOS_V2.0.6.md`。本项目按 GNU AGPLv3 提供对应源码。
