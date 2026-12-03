# FHL Image Studio 方汤圆版 · Windows V2.0.6

适用于 Windows 10/11 x64。日常使用请选择 Windows-Portable.zip；需要审阅或自行构建桌面程序，请选择 Windows-Source.zip。

## 此次更新

- FHL 一键配置、独立文本 API 和 Images 配置使用新地址 `https://www.007.team`。顶栏注册链接为 `https://www.007.team/register?aff=LPUH6EEHGK3R`，原邀请码继续有效。
- 升级时，程序会将匹配旧 FHL 官方地址的已保存配置迁移到新地址，支持旧地址末尾带 `/v1` 或斜杠。模型、并发与凭据关联继续沿用，自定义服务地址由用户管理。
- 对于从 Windows V2.0.4 升级的用户，本版也包含生图模型目录和透明 PNG 支持。目录按当前服务商提供的精确 GPT Image 2.x 模型展示，不可调用项会显示原因；支持原生透明的 2.5 及更高版本还须满足服务商和路由条件。透明输出会检查真实 Alpha。`gpt-image-2` 继续支持普通图像和旧绿幕流程。

Windows 便携包仅交付桌面程序，手动 CLI 启动器和 CLI 可执行文件已移出用户包。

## 安装与首次配置

1. 下载 `FHL-Image-Studio-Desktop-V2.0.6-Windows-Portable.zip` 与 `SHA256SUMS.txt`。在 PowerShell 中用 `Get-FileHash -Algorithm SHA256 <文件路径>` 核对下载文件。
2. 完整解压到一个新的可写目录，双击 `一键启动FHL Studio V2.0.6.cmd`。
3. 新 Windows 用户首次启动时无活动 API 配置，默认文本模型为 `gpt-5.6-sol`。文本与生图分别配置自己的凭据和模型目录。已有 Windows 用户可能继续使用自己保存在系统凭据管理器中的凭据。

源码包和便携包均不预置 API Key。源码及开源许可随 `FHL-Image-Studio-Desktop-V2.0.6-Windows-Source.zip` 提供。Photoshop Bridge 继续使用 v1 协议；本次发布面向 Windows 桌面端。
