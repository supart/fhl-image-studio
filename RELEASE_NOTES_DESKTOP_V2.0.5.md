# FHL Image Studio Windows 桌面版 V2.0.5 开发基线

状态：2026-11-06 已建立独立开发目录，尚未发布。

V2.0.5 从 Windows V2.0.4 正式发布分支的发布结果提交 `f429b31a7360cd1561a1a3efc40c24a388053c06` 开始，当前只用于后续 Windows 桌面开发。该文件是发布说明草案，不代表 GitHub Release、Portable ZIP 或源码 ZIP 已生成。

## 基线承诺

- 初始行为与 V2.0.4 正式版一致，不改变 API Key/Credential Manager 存储语义。
- 默认启动状态为无 API、无活动 Profile，文本模型为 `gpt-5.6-sol`。
- Photoshop Bridge v1、`/health`、`/session`、`/profile`、capabilities 协商和 Portable 对接文件格式保持兼容。
- 多图参考继续重复使用 multipart `image` 字段；局部重绘裁切和贴回关系保持不变。
- Windows Portable 数据目录结构保持不变。

## 当前发布边界

本阶段不推送、不打标签、不创建 GitHub Release，不修改远程 `main`、V2.0.3、macOS、Android、Photoshop 插件或独立 `FHL-PS-Bridge-Contract`。不读取或打包本机 API Key、Token、Credential Manager、WebView、用户图片、PSD、历史、任务或日志，也不调用真实或付费 API。

## 基线验证

验证命令使用离线 Mock，结果记录在 `PROJECT_CONTEXT.md` 和 `docs/changes/2026-11-06-windows-v2.0.5-development-baseline.md`。正式发布前必须另行完成版本、功能、Portable 安全、源码脱敏和人工验收。
