# Intelligent UI for DSH Go · 4.15.2-go.1

这个预览包为 DSH Go v2.3.3 提供原生聊天图解、离线画布和 Harness 网页渲染。沿用 `dsh-intelligent-ui` 包名、`intelligent-ui` 代码块和同一套受限 JSX。无需重编译 App。桌面版和 Go 包在同一 profile 中只能保留一个。Go 包不接入桌面自动更新源，避免被普通包覆盖。

## 安装

- **Android 本机**　启动本机引擎，确认插件页顶部目标为本机。进入「设置 → 插件 → 已安装 → 从本地导入」，选 `dsh-intelligent-ui-4.15.2-go.1.tgz`，核对名称、来源和画布权限，安装并启用。重启引擎后新建对话。同名包存在时 App 拒绝覆盖，先保留原包和配置，再决定是否替换。
- **SSH 主机**　需使用具备兼容 dsh-go-bridge 的主机和可达的 HTTP、WebSocket 通道。在主机实际运行的 profile 中安装。例如运行 `dsh plugin --profile web add ./dsh-intelligent-ui-4.15.2-go.1.tgz`，重启对应引擎。单独安装在电脑 desktop profile 不会同步到 web。按该主机要求选择 Node 和 DSH 版本。
- **iOS、鸿蒙**　没有 Android 同款本地 TGZ 导入入口。可连接已安装插件的兼容主机。**DSH Remote 中转**不提供原生插件桥接，能打开主机网页版时用「设置 → 界面 → 打开网页版」。若仅有无桥接原生端，请用该端已启用的 dsh-ui 可视化回复，不能直接解析 Intelligent UI。
- **回退**　在安装目标的插件详情停用，按需移除该包并恢复原包。原始会话仍保留声明，缺少渲染器时可能显示代码。不要删除个人组件目录。

## 真机验收

在新对话中要求助手分别输出以下声明，每一条单独放在标记为 `intelligent-ui` 的代码块中。普通用户消息和普通 JSON 围栏不会触发插件。

1. `{"use":"interval-relation","params":{"width":4,"step":2,"unit":"块"}}`。原生预览拖动滑块，步长 2、4、7 分别重叠 2 块、刚好衔接、间隔 3 块。
2. `{"use":"checklist","params":{"items":"车票|行李|证件","checked":"100"}}`。切换清单，确认状态只在卡片里变化。
3. `{"use":"wave"}`。点「完整图解」，检查圆周投影、拖动和播放。返回后从会话详情的插件页打开画布，可粘贴原始图块。切到网页版复查同一条消息。
4. 请助手生成一幅长度超过 512 字符的受限 JSX 关系图。在连接状态下点「完整图解」，确认图形与消息一致。切换深浅色、转屏、重开历史消息，检查长图与多图没有串图。

默认 44 个模板中 15 个有直接原生预览，10 个示例中有 3 个。预览可能使用表格或指标呈现原图数据。其余使用完整画布入口。完整图从原始声明重新初始化，预览控件状态不传入。离线指画布使用随包静态资源，首次加载、从消息打开和长图传输仍依赖主机。画布不提供文件下载，网页版保留原有导出功能，手机的文件保存行为待验收。

## 能力和边界

- 原生端需要 NA v1.5 的 message.fences、canvas、open-params 和可用的 WebView。插件只声明画布能力，无剪贴板、文件、Root 或消息全文权限。插件会在宿主进程内处理与标签匹配的图块。对外部 Agent 也注册渲染入口，但不替它们自动安装技能。
- 单个图块上限 16 KiB UTF-8，视图不超过 60 个节点和 6 层。长图按会话和随机标识传输，内存最多缓存 64 块，重启后失效。过期或断线时可重开消息、手动粘贴声明或用网页版。不要在图中包含密码等敏感信息。
- 聊天只解析随包模板和声明内快照，不能从宿主个人目录按任意名称读文件。私有组件需先用原有 library.mjs 导出声明。
- [安装指南](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/zh/08-plugins.md) · [网页模式](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/zh/05-web.md) · [原生协议](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/design/native-plugins-protocol.md)

## Build and test

Run from the Intelligent UI source root using Node 22.19+ and npm. The actual DSH host has its own runtime requirements. The optional upstream integration test loads the pinned project's SDK and bridge on loopback. It simulates the Cordis loader and phone client. No Flutter device is involved.

```sh
npm run pack:dsh-go
npm run test:dsh-go
git clone --depth 1 --branch v2.3.3 https://github.com/ccch1mneyyy/dsh-Go.git .scratch/dsh-go-upstream
npm run verify:dsh-go
```

The archive is written to dist/. Use CHROME_PATH for a nonstandard browser path. The SDK formula test and headless browser subtest are conditional on the upstream checkout and browser availability. To verify an extracted package, run `node dsh-go/verify-upstream.mjs <upstream-root> <extracted-package>`. For Android, import the TGZ under Settings → Plugins → Installed on the local engine. For SSH, install on the active host profile with the native bridge. Use Web mode when the bridge is unavailable.
