# Android V2.0.6 本地发布准备

基线：`v2.0.5-android`。本版：`V2.0.6 / 1050006`，分支 `codex/android-v2.0.6-upgrade`，构建标识 `android-v2.0.6-release`。本次仅准备本地附件。V2.0.5 的推送授权不适用于本版。

1. 从候选提交导出干净源码。保留许可证与署名，逐文件核对源码 ZIP、Git Blob 和解压快照。使用该源码构建前端与 Android Release，私有签名配置只注入本地构建进程。
2. 使用 apksigner 和 apkanalyzer 校验证书 SHA-256 `6b04a805e50cf66e37c740ad0336bbdf6445653f93802005967babf472e8da36`、v2 签名、包名 `top.fangtangyuan.fhlstudio.android`、版本、minSdk 28、targetSdk 34 以及 debuggable=false。缺少原签名时停止。
3. 以 `FHL-Image-Studio-Fangtangyuan-V2.0.6-Android-` 为前缀，准备五项附件：`Release-YYYYMMDD.apk`、`Release-YYYYMMDD.zip`、`Release-YYYYMMDD.sha256.txt`、`Source-YYYYMMDD.zip`、`Source-YYYYMMDD.sha256.txt`。Release 校验文件覆盖 APK 和 ZIP；ZIP 内只放与外部逐字节一致的 APK。
4. 用 `scripts/check-android-release-safety.ps1` 扫描工作区、Git 可达内容、APK、两个 ZIP 及最终附件；发现凭据、私人文件或读取错误时停止。中文说明见 [本版更新说明](./RELEASE_NOTES_V2.0.6_ANDROID.md)。
5. 发布前在隔离设备分别验证全新安装、从 V2.0.5 正式包保数据覆盖升级，以及画布、参考图与系统返回行为。使用 Android MCP Lab；保留用户手测模拟器。未执行的检查如实记入审核记录。

取得本版单独发布授权后，才可推送该 Android 分支、在已核验提交创建 `v2.0.6-android`、上传五项附件并逐项复下载核验。正式标题为「FHL Image Studio 方汤圆版 V2.0.6 Android」；保持 `latest=false`，不改 main 或其他版本。
