# FHL Image Studio macOS V2.0.6

FHL 已更换 API 请求地址。使用 V2.0.5.1 或更早版本的 Mac 用户可覆盖安装本版，继续使用已有配置。

## 本次更新

- 生图、图生图与编辑、模型拉取、提示词优化和图片反推统一使用 `https://www.007.team`。桌面端和 CLI 均使用新地址，请求失败时不会回退到旧站。
- 首次打开新版时，已保存的官方 Images 和 Responses 配置会自动换址，包括以 `/v1/` 结尾的旧官方地址。保留已选模型、十个 Images 槽位和原有凭据关联，无需重新填写 Key。自定义中转地址、注册入口和顶部推广链接沿用原设置。
- 通过 CLI 使用旧官方配置时，CLI 在读取配置时转换地址。命令行或环境变量中显式指定的地址优先。

## 下载与升级

1. **安装使用**请下载 `FHL-Image-Studio-Desktop-V2.0.6-macOS-Universal.dmg`。**查看或编译源码**请下载 `FHL-Image-Studio-Desktop-V2.0.6-Source.zip`。`SHA256SUMS.txt` 提供两份文件的 SHA-256。
2. 核对校验和后退出旧版，打开 DMG，把 `FHL Studio.app` 拖到“应用程序”（Applications），升级时选择“替换”。同一 macOS 账户可继续使用原有配置、历史和图片。新账户首次使用需配置自己的 Key。
3. 本版适用于 macOS 13 及以上的 Apple Silicon 和 Intel Mac。采用 ad-hoc 签名与 hardened runtime，未进行 Apple 公证。因无法验证开发者而被阻止时，可在确认下载来源和校验和后，从“系统设置 → 隐私与安全性”针对本应用选择“仍要打开”。详细步骤见 DMG 内的 `README_MACOS.md`。

## 交付范围

安装包和源码包不附带个人 API Key、Keychain 数据、用户或手动测试图片、历史、日志、WebKit 数据和本机配置。Apple Silicon 已完成本机启动验收，Intel 切片完成构建与静态验证。

本版由方汤圆基于 Image-Studio 独立维护，源码按 AGPLv3 提供。[原项目](https://github.com/RoseKhlifa/Image-Studio) · [方汤圆修改版](https://github.com/supart/fhl-image-studio)
