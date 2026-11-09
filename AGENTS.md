# Windows 桌面版 V2.0.5 发布候选规则

## 发布基线

- 本目录是 Windows 桌面版 V2.0.5 的独立本地发布候选工作树；开发入口仍保留在原 V2.0.5 开发工作树。
- 分支：`release/windows-v2.0.5`。
- 发布候选起点：`472c9a682906799af678095a1ff338a3727c419e`。
- 起始提交：`f429b31a7360cd1561a1a3efc40c24a388053c06`，它来自正式分支 `release/windows-v2.0.4` 的发布结果记录。
- 正式标签 `windows-v2.0.4-release`、V2.0.4 Release 和远程 `main` 均为只读基线。
- `product-version.json` 是唯一版本来源；运行元数据使用 `node scripts/sync-version-metadata.mjs --write|--check` 同步或校验。

## 边界与安全

- 只修改本目录中的 Windows 桌面源码和开发文档，不修改 V2.0.4 正式目录、V2.0.3、macOS、Android、Photoshop 插件或 `FHL-PS-Bridge-Contract`。
- `origin` 只作只读参考；本批不得推送、打标签或创建 GitHub Release，除非用户另行明确授权。
- 不读取、迁移或打包本机 API Key、Token、Credential Manager 数据、`config/cli.env.local`、WebView、用户图片、PSD、历史、任务或日志。
- 不运行真实或付费文本、反推或生图 API；自动验证必须使用离线 Mock。
- 桌面仍支持 FHL Images、APIMart 和 RunningHub profile；配置只通过 UI/本机安全存储流转，不把 Key 写入源码或交接记录。
- 保留稳定存储 namespace `fhl-image-studio-desktop`、开发 namespace `fhl-image-studio-desktop-dev` 和 `migration.desktop-v2.0.3` 标记。

## V2.0.4 兼容契约

V2.0.5 初始行为必须与 V2.0.4 正式版一致：

- API Key 和 Credential Manager 存储语义不变；默认无 API、无活动 Profile。
- 默认文本模型为 `gpt-5.6-sol`。
- Photoshop Bridge v1、`/health`、`/session`、`/profile` 和 capabilities 协商不变。
- Portable 对接文件名称和六字段格式不变。
- 多图参考继续使用重复的 multipart `image` 字段。
- 局部重绘的裁切、镜头、贴回关系不变。
- Windows Portable 数据目录结构不变。

## 工作方式

- 记录发布候选批次到 `docs/changes/`；用户可见变化写入 `CHANGELOG.md`；当前接手状态写入 `PROJECT_CONTEXT.md`。
- 日常检查：
  - `powershell -ExecutionPolicy Bypass -File .\scripts\dev-check.ps1 -Level Fast`
  - `powershell -ExecutionPolicy Bypass -File .\scripts\dev-check.ps1 -Level Batch`
- 需要版本同步时先改 `product-version.json`，再运行同步脚本和版本检查。
- 运行命令优先通过 Windows `cmd /c`；不要启动 `wails dev`、真实上游探测或生成请求完成基线验证。
- 不使用 `reset --hard`、`clean`、squash 或历史改写；撤销使用 `git revert`。
- 当前开发工作树的 `http://127.0.0.1:5173/` 由用户手动测试使用，本发布工作树不得停止或替换该服务。

本目录只生成本地候选 Portable、源码 ZIP 和校验清单；正式标签、推送和 GitHub Release 仍需用户另行授权。
