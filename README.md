# FHL Image Studio 方汤圆版

**Windows、macOS 和 Android 上的 AI 图像生成与编辑工具。**

从一句描述生成新图，也可以从一张参考图开始修改。在桌面画布上，你可以圈出要重绘的部分，对比修改前后，再把满意的结果用作下一轮的参考图。首次使用需要配置自己的 API Key。

**[Releases：预览与下载各平台最新版](https://github.com/supart/fhl-image-studio/releases)** · [快速开始](#快速开始) · [视频教学](#视频教学) · [使用文档](https://github.com/supart/fhl-image-studio/blob/main/docs/README.md) · [交流与支持](#交流与支持)

![FHL Image Studio 桌面工作台：中间并排展示同一主题的八张生成结果，左右两侧分别是生成设置和任务信息。](assets/readme/desktop.png)

## 核心特性

- **从文字或参考图开始。** 描述想要的画面，或导入参考图，说明要保留什么、修改什么。
- **写出可复用的提示词。** 桌面端可从模板起步，用 AI 优化描述，也可以用支持视觉输入的模型从图片反推提示词。
- **批量生成，分别挑选。** 在桌面端一次提交多个任务，从结果网格中挑图。想继续尝试某一张时，可以从历史记录恢复它的参数，或把它设为新的参考图。

**左图 · macOS：** 画布支持透明 PNG，灰白棋盘格标出了翠鸟周围的透明区域。**右图 · Android：** 上方是生成结果，下方是这次使用的两张参考图，方便对照。点击任一截图可查看原图。

<p><a href="assets/readme/macos.png"><img src="assets/readme/macos.png" alt="macOS 画布：透明 PNG 中的翠鸟显示在棋盘格背景上。" width="74%"></a> <a href="assets/readme/android.jpeg"><img src="assets/readme/android.jpeg" alt="Android 画布：上方是两个角色的生成结果，下方是两张参考图。" width="24%"></a></p>

## 桌面画布与 360° 全景

**改一处，再看差别。** 用箭头、方框或文字在画布上标出修改意图；需要局部重绘时，用蒙版涂出要改的区域。完成后可将两个结果并排，拖动分割线检查细节。

**从全景里重新取景。** 在 360° 工作台生成或导入一张 2:1 全景图，转到想看的方向，截取新的构图。需要修细节时，也可以把编辑好的局部图对齐后贴回全景。[查看全景工作台用法](https://github.com/supart/fhl-image-studio/blob/main/docs/panorama-360.md)

## 下载

**[打开 Releases，按平台选择发行版](https://github.com/supart/fhl-image-studio/releases)**。三个平台分别发布，列表顶部的版本不一定对应你的设备。

| 平台 | 在发行附件（Assets）中选择 | 如何打开 |
| --- | --- | --- |
| Windows | 文件名含 `Windows-Portable` 的 ZIP | 完整解压到本地文件夹，再启动程序。 |
| macOS | 文件名含 `macOS` 的 DMG | 打开磁盘映像，把 FHL Studio 拖到「应用程序」。 |
| Android | 扩展名为 `.apk` 的安装包 | 在 Android 设备上打开 APK，按系统提示安装。 |

支持的系统版本、升级步骤和校验文件见对应平台的发行说明。需要自行构建时，选同一条 Release 中标有 `Source` 的源码包。

## 快速开始

1. **连接服务。** 安装后打开设置，选择你使用的图像服务，填写该服务的 API Key，并选择可用的图像模型。
2. **生成第一张图。** 输入「雨后的街角书店，暖黄灯光，横幅构图」，开始生成。也可以先导入自己的照片，再描述想改的地方。
3. **继续修改。** 保存喜欢的结果，或把它作为参考图再试一句「保留书店和构图，把时间改成清晨」。桌面端还可以回到历史记录，调出上一轮的提示词和参数。

## 视频教学

两期 B 站实操可以分开看：上集演示电商图批量生成和 360° 全景编辑，下集演示在 PS 中使用 Image2，示例涵盖电商、游戏和建筑设计。

1. **上集 · 批量出图与全景：** [我把电脑变成了AI图像工厂！FHL Image Studio大升级(上)：40张电商同时生产＋真4K 360°全景生成编辑【B站AI创造公开赛】](https://www.bilibili.com/video/BV1hi3J6zEzp/?share_source=copy_web&vd_source=14e7addb24fe47e481755a7b60ce5a64)
2. **下集 · PS 实操：** [我把 AI 装进祖国版PS了！FHL Image Studio大升级（下）：开启 Image2 魔法许愿电商、游戏、建筑设计都能一句话实现【B站AI创造公开赛】](https://www.bilibili.com/video/BV1T23h6aEMa/?share_source=copy_web&vd_source=14e7addb24fe47e481755a7b60ce5a64)

## 配套工具

- **Photoshop：** 通过单独安装的 Photoshop 插件，可以用 Bridge 连接 Windows 桌面端。要确认版本是否兼容，请查看对应桌面版的发行说明。
- **Codex：** 想在编码会话里直接生图或改图，可使用独立的 [FHL Codex 生图插件](https://github.com/supart/FHL-Codex-Plugins)。

## 使用文档

[首次配置与使用](https://github.com/supart/fhl-image-studio/blob/main/docs/usage.md) · [功能说明](https://github.com/supart/fhl-image-studio/blob/main/docs/features.md) · [数据位置与故障排除](https://github.com/supart/fhl-image-studio/blob/main/docs/troubleshooting.md)

## 交流与支持

遇到问题、有功能建议，或想和大家分享使用经验，欢迎加入 QQ 群。**联系作者请在群里留言，作者不查看 [GitHub Issues](https://github.com/supart/fhl-image-studio/issues)。**

- **QQ 交流群：** `207550870`
- **方汤圆大群：** `666853288`

<a href="assets/readme/community.png"><img src="assets/readme/community.png" alt="方汤圆 AI 技术交流群的 QQ 入群二维码，可点击查看原图，也可使用上方群号加群。" width="245"></a>

反馈故障时，请说明平台、软件版本、操作步骤和错误提示；截图和日志中请隐去 API Key。

## 赞助商

感谢 **007CODEX 中转站** 对 FHL Image Studio 开发的支持。

[![007CODEX 中转站赞助横幅，点击前往平台注册页。](assets/readme/007codex.png)](https://www.007.team/register?aff=LPUH6EEHGK3R)

据赞助商介绍，007CODEX 提供稳定、价格合理的 API 中转服务，支持 GPT-6.2、GPT-6.1、Claude、哈基米等模型，以及 GPTimage 图像能力，适用于日常开发、团队协作和长期项目。具体服务范围、价格与活动以各平台官网说明为准。

## 项目来源与许可

FHL Image Studio 方汤圆版基于 RoseKhlifa 的 [Image-Studio](https://github.com/RoseKhlifa/Image-Studio) 早期版本二次开发，此后由方汤圆（Supart）独立开发和维护。感谢 RoseKhlifa 开源原项目。

本项目以 [GNU AGPLv3](https://github.com/supart/fhl-image-studio/blob/main/LICENSE) 发布。原项目署名和历史许可证记录见 [NOTICE](https://github.com/supart/fhl-image-studio/blob/main/NOTICE.md)，发行与源码说明见[开源合规说明](https://github.com/supart/fhl-image-studio/blob/main/COMPLIANCE.md)。
