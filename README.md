# PewPew 云客户端

## 下载客户端 · 0.1.10

当前为测试版，请按电脑类型下载：

| 你的电脑 | 直接下载安装包 | 版本说明与校验 |
| --- | --- | --- |
| **Windows · Intel / AMD 64 位** | **[⬇ 下载 Windows（.exe）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-windows-test.20261231/PewPewCloud_0.1.10_windows-x64_polish_test-20261231_setup.exe)** | [Windows 版本说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-windows-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-windows-test.20261231/SHA256SUMS.txt) |
| **Mac · Apple 芯片（M 系列）** | **[⬇ 下载 Mac Apple 芯片版（.dmg）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/PewPewCloud_0.1.10_macos-arm64_test-20261231.dmg)** | [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/SHA256SUMS.txt) |
| **Mac · Intel 芯片** | **[⬇ 下载 Mac Intel 版（.dmg）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/PewPewCloud_0.1.10_macos-intel_test-20261231.dmg)** | [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/SHA256SUMS.txt) |

Mac 需要 macOS 11 或更新版本。芯片类型可在苹果菜单 →「关于本机」查看：M 系列选 Apple 芯片版，Intel 处理器选 Intel 版。

## 安装与更新

### Windows

- 安装前先断开连接，并从托盘退出客户端。安装失败请取消，不要点「忽略」，无需删除订阅配置。
- 0.1.5 及以上版本可通过「关于 → 检查更新」升级；更早版本需手动安装。
- 首次启用「增强兼容」可能需要管理员授权。
- 安装包未做代码签名，Windows 可能提示未知发布者，请确认下载来源。
- 网络异常时，可重新打开客户端检查连接，或在「偏好设置」中选择「恢复网络」。

### macOS

- 首次安装请查看 [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231)。本版未做 Apple 开发者认证，Intel 版尚未经过真机测试。
- 暂不支持自动更新，新版本需手动下载。
- 首次启用「增强兼容」需要管理员授权；此模式下更换 Wi-Fi 后，请断开并重新连接。

## 使用

1. 导入 PewPew 云订阅链接。
2. 选择线路，以及智能或全局模式。
3. 点击「连接」。

客户端支持更新订阅、查看剩余流量和套餐到期时间，并提供标准与增强兼容模式。

线路连续连接失败时只提示，点击「换过去」才切换。更新订阅会保留仍存在的手选节点；订阅自身的「自动选择」仍可能换线，可按界面提示固定线路。

Discord 语音和直播可使用增强兼容；延迟测试不代表通话质量，详见 [使用说明](https://github.com/xinlexu/pewpew-client/blob/v0.1.10-windows-test.20261231/docs/discord-route-probe.md)。

客服微信：`PewPew_VPN`。

## 文档与反馈

- [English guide](docs/README_en.md)
- [版本记录](Changelog.md) · [开发与贡献](CONTRIBUTING.md) · [多语言贡献](docs/CONTRIBUTING_i18n.md)
- [问题反馈](https://github.com/xinlexu/pewpew-client/issues/new/choose)

## 开发

基于 Tauri、React、TypeScript、Rust 与 mihomo / Clash.Meta。

```shell
pnpm i
pnpm run prebuild
pnpm dev
```

前端构建检查：`pnpm web:build`。

## 开源致谢与许可

本项目基于以下开源项目构建：

- [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev)
- [mihomo / Clash.Meta](https://github.com/MetaCubeX/mihomo)
- [Tauri](https://github.com/tauri-apps/tauri)
- [Vite](https://github.com/vitejs/vite)

遵守 [GPL-3.0 开源许可](./LICENSE)，感谢上游项目及社区贡献者。
