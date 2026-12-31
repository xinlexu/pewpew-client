# PewPew 云客户端

## 下载客户端 · 0.1.10

按你的电脑类型，点击对应的下载链接：

| 你的电脑 | 直接下载安装包 | 版本说明与校验 |
| --- | --- | --- |
| **Windows · Intel / AMD 64 位** | **[⬇ 下载 Windows（.exe）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-windows-test.20261231/PewPewCloud_0.1.10_windows-x64_polish_test-20261231_setup.exe)** | [Windows 版本说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-windows-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-windows-test.20261231/SHA256SUMS.txt) |
| **Mac · Apple 芯片（M 系列）** | **[⬇ 下载 Mac Apple 芯片版（.dmg）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/PewPewCloud_0.1.10_macos-arm64_test-20261231.dmg)** | [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/SHA256SUMS.txt) |
| **Mac · Intel 芯片** | **[⬇ 下载 Mac Intel 版（.dmg）](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/PewPewCloud_0.1.10_macos-intel_test-20261231.dmg)** | [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231) · [SHA-256](https://github.com/xinlexu/pewpew-client/releases/download/v0.1.10-macos-test.20261231/SHA256SUMS.txt) |

**Mac 不知道选哪版？** 点左上角苹果菜单 →「关于本机」：显示 Apple / M 系列芯片选 Apple 芯片版，显示 Intel 处理器选 Intel 版。Mac 需要 macOS 11 或更新版本。

以上均为内测版。Windows 支持应用内检查更新；Mac 目前需手动下载更新。

PewPew 云客户端是面向 PewPew 云用户的简化版桌面客户端，用于导入订阅链接、选择线路并一键开启网络连接。

本项目基于 Clash Verge Rev、mihomo / Clash.Meta 与 Tauri 构建，不重写网络内核，只针对 PewPew 云使用场景做品牌化与客户版界面简化。

## 文档导航

- [English guide](docs/README_en.md)
- [版本记录](Changelog.md) · [开发与贡献](CONTRIBUTING.md) · [多语言贡献](docs/CONTRIBUTING_i18n.md)
- [问题反馈](https://github.com/xinlexu/pewpew-client/issues/new/choose)

本仓库的发布页面区分当前内测包与历史构建；旧 `autobuild` 仅供追溯，不作为当前下载入口。

## 安装与更新

### Windows

> **风险提示：0.1.3 安装期间曾报告整机无响应，根因尚未确认；0.1.4 也有客户端无法从后台退出的反馈。本包不能宣称已经修复卡死。请优先在有快照的 Windows 虚拟机测试，不建议在重要工作电脑直接覆盖安装或广泛分发。**

- 安装包未做 Windows Authenticode 代码签名，仅供内部测试。Windows 可能提示未知发布者，请确认下载来源并核对校验值。
- 0.1.10 更新了橘猫云朵界面、浅深色主题、Windows 标题栏和客服窗口，保留标准 / 增强兼容模式。
- Windows 后台服务改用独立的 `pewpew_service` 和控制管道，避免与 Clash Verge 的服务共用标识。升级后第一次开启增强兼容会请求一次管理员授权；安装器只迁移属于 PewPew 安装目录的旧服务。
- 默认代理端口改为 `7966`（SOCKS / HTTP 备用端口为 `7967` / `7968`），旧默认端口会自动迁移，自定义端口保留。检测到其他代理软件时建议先退出，端口被占用时可换端口连接。
- Windows 0.1.5 及以上版本可在「关于 → 检查更新」获取 0.1.10。0.1.4 及更早版本需要手动安装一次。
- Windows 正常关机、重启或注销时会尝试关闭本客户端设置的代理。如果异常断电后网络不通，请打开 PewPew 重新检查连接。若连接核心启动报错，客户端不会重新开启系统代理，并会尝试清理匹配且明确拒绝连接的本地代理。仍有问题可在「偏好设置」中选择「恢复网络」。
- 安装器不再强制结束客户端；请先断开连接并从托盘退出。残留核心仅在核对所属安装路径后尝试结束，等待或写入失败则中止安装。
- 修正后台服务辅助程序的 Windows 路径处理，检查文件写入磁盘结果，并新增分阶段安装日志：`%APPDATA%\com.pewpewcloud.client\logs\installer.log`。未更换 mihomo 内核；文件刷新不能保证强制断电后文件完整。
- Windows 隔离回归测试和构建检查已通过；真实管理员升级、活动 TUN、火绒/ACE 环境及退出卡住问题仍待验证。安装错误请取消，不要选择“忽略”；无需删除订阅配置。

### macOS

- Apple 芯片版和 Intel 版均已发布，下载入口见上表；需要 macOS 11 或更新版本。
- 首次安装请查看 [Mac 安装说明](https://github.com/xinlexu/pewpew-client/releases/tag/v0.1.10-macos-test.20261231)。本版未做 Apple 开发者认证；Intel 版尚未在 Intel Mac 上实际验证。
- Mac 目前不支持自动更新，新版本需手动下载。
- 第一次启用「增强兼容」需要管理员授权；使用增强兼容时更换 Wi-Fi，请断开后重新连接。

## 主要功能

自 0.1.8 起停用了依赖旧服务器的 Discord 专项短测。语音和直播仍可使用增强兼容，流量跟随订阅规则和所选线路；UDP 支持标志和延迟测试不代表通话质量实测。详见 [Discord 使用说明](https://github.com/xinlexu/pewpew-client/blob/v0.1.10-windows-test.20261231/docs/discord-route-probe.md)。

客户端发现线路连续连不上时只提示并推荐线路，点「换过去」才切换；更新线路会保留仍存在的手选节点。订阅自身的「自动选择」仍可能改变节点；有手动选择路径时，可点「固定这条」固定当前线路。

- 导入 PewPew 云订阅链接
- 更新线路订阅
- 显示剩余流量、下次重置时间、套餐到期时间
- 选择可用线路
- 切换智能模式 / 全局模式
- 一键开启或关闭 PewPew 云
- 展示客服微信：`PewPew_VPN`
- 保留开源许可与上游致谢

## 使用说明

1. 打开 PewPew 云客户端。
2. 粘贴 PewPew 云订阅链接并导入线路。
3. 在线路列表中选择合适的线路。
4. 按需选择智能模式或全局模式。
5. 点击“连接”开始使用。

如需帮助，请联系 PewPew 云客服微信：`PewPew_VPN`。

## 开发

本项目使用 Tauri、React、TypeScript、Rust 与 mihomo / Clash.Meta。

本地开发命令：

```shell
pnpm i
pnpm run prebuild
pnpm dev
```

前端构建检查：

```shell
pnpm web:build
```

## 上游致谢

PewPew 云客户端基于以下开源项目构建：

- [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev)
- [mihomo / Clash.Meta](https://github.com/MetaCubeX/mihomo)
- [Tauri](https://github.com/tauri-apps/tauri)
- [Vite](https://github.com/vitejs/vite)

感谢上述项目及社区贡献者。

## 开源许可

本项目遵守 GPL-3.0 开源许可。详情请查看 [LICENSE](./LICENSE)。
