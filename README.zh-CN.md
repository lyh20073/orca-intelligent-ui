<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/hero-banner-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/hero-banner-light.png">
  <img alt="Intelligent UI · 把 AI 回答升级为可视化交互，并在 Orca 中掌控 Bot 进度与项目体检" src="docs/gallery/hero-banner-light.png" width="100%">
</picture>

<br>

# Intelligent UI

**让任意 Agent 的聊天回答一眼看懂，并在 Orca 中掌控你的 Bot 进度、待决事项与项目体检。**

[![Release](https://img.shields.io/badge/release-v4.16.0-087a77?style=flat-square)](https://github.com/lyh20073/orca-intelligent-ui/releases/tag/v4.16.0)
[![Orca](https://img.shields.io/badge/Orca-4.16.0%20%7C%2044%20组件-c25915?style=flat-square)](#2-orca-专属--bot-与项目工作掌控中心)
[![DeepSeek Harness](https://img.shields.io/badge/DSH-4.16.0-3474ce?style=flat-square)](#3-一分钟快速开始)
[![Antigravity](https://img.shields.io/badge/Antigravity-0.3.0-5855be?style=flat-square)](#3-一分钟快速开始)
[![DSH Go](https://img.shields.io/badge/DSH_Go-4.16.0--go.1-33647c?style=flat-square)](#dsh-go)
[![License](https://img.shields.io/badge/license-MIT-6e7781?style=flat-square)](LICENSE)

[English](README.md) ·
[全 Agent 可视化回答](#1-全-agent-通用--chat-可视化交互回答) ·
[Orca 工作掌控中心](#2-orca-专属--bot-与项目工作掌控中心) ·
[快速安装](#3-一分钟快速开始) ·
[按需展开详情](#4-更多细节按需展开) ·
[B 站演示](https://www.bilibili.com/video/BV1RMU9zjEjR/) ·
[QQ 群 425540944](#智能社区与致谢)

<sub>图解由 Intelligent UI 引擎渲染，支持 GitHub 明暗主题切换。</sub>

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/dual-pillars-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/dual-pillars-light.svg">
  <img alt="Intelligent UI 双主线能力架构：左侧为全 Agent 通用的 Chat 可视化交互回答，右侧为 Orca 专属的 Bot 与项目掌控中心" src="docs/gallery/dual-pillars-light.svg" width="100%">
</picture>

---

## 1. 全 Agent 通用 · Chat 可视化交互回答

![Any Agent](https://img.shields.io/badge/Any_Agent-Codex%20%7C%20Claude%20%7C%20Antigravity%20%7C%20DeepSeek-087a77?style=flat-square)

**核心不是“多画一张配图”，而是把需要反复心算和脑补的长文字回答，变成段落旁可直接操作的图解。**

### 同样的问题，看文字 vs 看图解

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/before-after-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/before-after-light.png">
  <img alt="传统纯文字回答与 Intelligent UI 交互回答对比" src="docs/gallery/before-after-light.png" width="100%">
</picture>

### 核心交互体验（真实引擎渲染动图）

<table>
  <tr>
    <td width="50%" valign="top">
      <h4 align="center">参数滑块实时联动 · 动手就懂</h4>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/chat-break-even-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/chat-break-even-light.png">
        <img alt="按次付费与月卡对比滑块联动动图" src="docs/gallery/chat-break-even-light.png" width="100%">
      </picture>
      <p><sub>拖动滑块同步改变曲线、读数、公式与文字结论；在 Orca 回复中一次最多可在对应段落旁穿插 <b>1–8 幅独立图解</b>。</sub></p>
    </td>
    <td width="50%" valign="top">
      <h4 align="center">多路径泳道图 · <code>pipeline</code></h4>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/chat-pipeline-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/chat-pipeline-light.png">
        <img alt="处理管线泳道图三条路径切换动图" src="docs/gallery/chat-pipeline-light.png" width="100%">
      </picture>
      <p><sub>按阶段分道展示异常分支与主干流程，切换路径即可高亮对应链路并展开节点说明。长回答开头还可自动生成 <code>outline</code> 章节导览卡。</sub></p>
    </td>
  </tr>
</table>

### 44 个内置组件 × 个人组件库（Design-first 越用越顺手）

开发版会先找出读者需要自己还原的关系。比如比较两次排布时，让读者能追踪同一对象，遇到模板无法表达的边界则补画局部。用 `--list 分页` 或 `visual_list` 按关系查找组件，多个词以空格分隔。旧组件可以按名称推断关联词。新组件可附加[用途、关系、场景和限制](intelligent-ui/references/jsx.md)，保存在本机组件旁的独立 JSON 中。搜索提示不随 JSX 导出，旧客户端仍可渲染原组件。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/chat-components-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/gallery/chat-components-light.png">
  <img alt="28 个通用组件示例合集：可播放正弦波、点阵分解、科学热力图与前后对照" src="docs/gallery/chat-components-light.png" width="100%">
</picture>

- **先设计，再组合（默认开启）**：在「设置 → Agent 回答 → 优化图解设计并积累个人组件」开启后，Agent 会先判断哪些关系必须同时可见、哪些细节适合点开查看，再检索基础库与个人库，缺口逐个沉淀为参数化通用组件存入 `~/.agents/intelligent-ui/components`。关闭后仍可正常绘图与复用两库，只是停止自动新增。
- **支持全场景表达**：除了滑块、对比表、清单、Tabs 和 `pipeline`，还提供 `Heatmap`、`Scatter`、`ErrorBand`、`Timeline`、`Graph`、`Sequence` 等科学绘图与结构图。
- **试试这句提问**：
  > 「用 Intelligent UI 比较单次 30 元和月卡 180 元，让我拖动调整价格和次数。」

### 多宿主支持一览

| 宿主 | 当前版本 | 内置组件 | 呈现方式 | 宿主版本范围 |
| --- | --- | --- | --- | --- |
| **Orca** | **4.16.0** | 44 个（含看板与体检） | 回复正文内联 HTML，1–8 张分段落插图 | Orca `1.4.314+` |
| **DeepSeek Harness** | **4.16.0** | 44 个 | 消息内声明式渲染，随消息保存 | DSH `>=0.2.2-rc.2 <0.4.0-0` 或 `0.4.0-rc.1` |
| **DSH Go** | **4.16.0-go.1** 预览 | 44 个 | 15 个默认模板可原生预览，全部可在离线画布打开 | v2.3.3 协议验证，真机待测 |
| **Antigravity App** | **0.3.0** | 44 个 | 桌面端 MCP Apps 交互卡片（CLI/IDE 输出摘要） | Antigravity App `2.34+` |
| **独立模式（CLI）** | 随包附带 | 全部 | 生成零依赖自包含 HTML 文件 | Node.js `22+` |

---

## 2. Orca 专属 · Bot 与项目工作掌控中心

![Orca Exclusive](https://img.shields.io/badge/Orca_Exclusive-Workspace%20%26%20Bot%20Command%20Center-c25915?style=flat-square)

**在 Orca 中多 Bot、多项目并行推进时，你不必再翻聊天记录猜进度。** 这一组能力将零散的任务状态、依赖阻塞与工作区健康度直接收拢为可操作、只读安全的交互视图：

### ① 掌控工作进度：多 Bot 团队看板 & 关联对话溯源

<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/orca-team-tracker-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="docs/gallery/orca-team-tracker-light.png">
    <img alt="Orca 多 Bot 团队任务总览看板示例（虚构数据）" src="docs/gallery/orca-team-tracker-light.png" width="660">
  </picture>
</div>

- **免 Todo Kanso 直读原生事项**：总览（Overview）与当前 Bot 可直接读取本机未关闭的 Orca 原生 Bot 事项，装了 Todo Kanso 则自动汇总项目进度。
- **单 Bot 与团队双视图**：`task-tracker` 与 `team-tracker` 支持按成员、状态筛选、搜索与分页，活跃进程数独立统计，每项任务只计一次；本机勾选标记跨扫描保留，不回写原任务。
- **定位关联对话（v4.15.1 新增）**：在「任务 → 关联对话 → 定位对话」一键复制会话 ID，核实活动终端可直接聚焦，支持的工作树可一键打开；本机记录可预览并标记原提问、进展与验收依据。

### ② 看清“现在需要我做的事”：待决策积压 & 依赖证据矩阵

<table>
  <tr>
    <td width="42%" valign="top">
      <ul>
        <li><b>待决事项在上、下游受阻在下</b>：选中任一待决项，立即高亮它阻塞的所有下游任务与关联证据行，共享下游任务自动去重计数。</li>
        <li><b><code>--attention</code> 快速聚焦</b>：追问「现在全局有哪些事等我拍板？」即可只看 <code>needs_you</code> 项而不覆盖磁盘完整快照。</li>
        <li><b>关系已核实 ≠ 前提已满足</b>：连线与矩阵共用同一组来源、时间与依据元数据；图内切换仅作本地高亮，<b>绝不会误提交审批或修改外部状态</b>。</li>
      </ul>
      <blockquote><p><sub>试问：「有哪些工作在等我拍板？各阻塞了哪些下游任务？」</sub></p></blockquote>
    </td>
    <td width="58%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/orca-decision-backlog-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/orca-decision-backlog-light.png">
        <img alt="待决策积压与依赖证据关系图交互动图（虚构示例）" src="docs/gallery/orca-decision-backlog-light.png" width="100%">
      </picture>
    </td>
  </tr>
</table>

### ③ 优化项目与工作区：14 项只读体检视图 + 6 类症状诊断

<table>
  <tr>
    <td width="58%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/gallery/orca-workspace-checkup-dark.png">
        <source media="(prefers-color-scheme: light)" srcset="docs/gallery/orca-workspace-checkup-light.png">
        <img alt="工作区总览理解与优化标签切换动图（虚构示例）" src="docs/gallery/orca-workspace-checkup-light.png" width="100%">
      </picture>
    </td>
    <td width="42%" valign="top">
      <ul>
        <li><b>理解工作区（6 项）</b>：协作层级、指令审计、依赖影响、权限边界、完成证据、上次成功对照。</li>
        <li><b>优化工作区（7 项）</b>：资源监控、自动化排程时间轴、工作历史分布、交接等待分析、模型与额度消耗、待决策积压、清理候选。</li>
        <li><b>侧栏一键复制提问</b>：在「组件 → 基础」的 3 个独立下拉框中选择任务追踪（2）或工作区分析（14），点击即可复制提问粘贴到聊天。配合 <a href="intelligent-ui/references/workspace-audit.md">工作区诊断指南</a> 还能按症状做只读案例排查。</li>
      </ul>
    </td>
  </tr>
</table>

> [!TIP]
> **隐私与安全底线**：所有工作区视图均为**只读报告**，仅基于你授权提供的日志/快照/回执渲染，缺证据一律标注「未知」，不会自动监控电脑、拉取账单、删除文件或执行审批。看板数据采集可随时用一条命令全部关闭，详见下方折叠说明。

---

## 3. 一分钟快速开始

DSH Go 为预览版，其他三个包为正式版。需要关闭任务看板的本地读取和保存时，请参阅[本地文件与信任](#本地文件与信任)。

<a id="orca"></a>
<details open>
<summary><b>Orca（推荐 · 解锁全部 44 组件、任务看板与工作区体检）</b></summary>

1. 要求 **Orca `1.4.314+`** 与同机 **Node.js `22+`**。前往 [Orca 插件中心](https://orca.dev/plugins/lyh20073/orca-intelligent-ui) 安装，或在设置 → 插件中从 Git 安装：
   ```sh
   orca plugin install lyh20073/orca-intelligent-ui@v4.16.0
   ```
   也可下载 [Orca ZIP 包 v4.16.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/Intelligent-UI-4.16.0.zip) 通过「从文件夹」安装。
2. 首次接入时，打开右侧 **Intelligent UI** 面板，进入 **设置 → 聊天接入 → 安装或升级共享技能**，确认 Skill 版本与插件一致。
3. 开启 **Settings → Chat UI → Inline visuals**，新建支持本地工具的原生聊天，直接提问即可。

从 `4.15.5` 开始，**随插件更新共享技能** 默认开启。新版插件启用后，工作进程会在本机备份并升级已安装的旧版 Skill，无需打开面板。新建聊天即可使用新版。可在 **设置 → 版本与更新** 关闭，原来已关闭的选择会保留。此开关不负责下载插件。

只有文件与已知版本完全匹配才会自动升级。新版 Skill 和本地修改会保留，看板设置不变。插件启用期间工作进程常驻，自动升级失败时状态栏会提示，检查文件后可刷新面板重试。需要回退 Skill 时请先关闭联动。

</details>

<a id="deepseek-harness"></a>
<details>
<summary><b>DeepSeek Harness（DSH 桌面端 · 44 个内置组件）</b></summary>

在「插件 → 实验性插件」开启 **自定义插件索引**，进入「发现 → 添加索引源」粘贴：
```text
https://raw.githubusercontent.com/lyh20073/orca-intelligent-ui/main/dsh-index.json
```
搜索 `dsh-intelligent-ui` 核对版本与权限后安装。或下载 [TGZ 安装包 v4.16.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/dsh-intelligent-ui-4.16.0.tgz) 执行：
```sh
dsh plugin --profile desktop add ./dsh-intelligent-ui-4.16.0.tgz
```
重启桌面端并新建聊天即可。详见 [DSH 说明](dsh/README.md)。

</details>

<a id="dsh-go"></a>
<details>
<summary><b>DSH Go（手机原生聊天、离线画布与网页版 · 预览）</b></summary>

Android 本机引擎可在「设置 → 插件 → 已安装 → 从本地导入」选择 [DSH Go 安装包](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/dsh-intelligent-ui-4.16.0-go.1.tgz)，启用后重启引擎。连接 SSH 时在目标主机实际使用的配置中安装。原生预览需要兼容的桥接。

Go 包与桌面包同名，勿在同一配置中同时安装。[安装范围、回退与真机验收](dsh-go/README.md)

</details>

<a id="antigravity"></a>
<details>
<summary><b>Antigravity App（桌面端 MCP Apps 卡片 · 44 个内置组件）</b></summary>

下载并解压 [Antigravity 插件 ZIP v0.3.0](https://github.com/lyh20073/orca-intelligent-ui/releases/download/v4.16.0/intelligent-ui-antigravity-0.3.0.zip) 到 `intelligent-ui-antigravity-0.3.0` 目录，在其上级目录运行：
```sh
agy plugin validate ./intelligent-ui-antigravity-0.3.0 --strict
agy plugin install ./intelligent-ui-antigravity-0.3.0
```
在 Orca 内调用 Antigravity 时自动交由 Orca 内联 HTML 渲染，避免工具冲突。详见 [Antigravity 说明](antigravity/README.md)。

</details>

<details>
<summary><b>独立模式 / 仅安装共享 Skill（无 Orca 也可体验）</b></summary>

解压发行包后，无需 `npm install` 即可直接生成独立交互 HTML：
```sh
node intelligent-ui/scripts/render.mjs --standalone examples/wave.jsx
```
如需为本机已检测到的 Agent 建立共享技能链接，运行 `node install.mjs`（已知旧版用 `node install.mjs --upgrade`）。

</details>

---

## 4. 更多细节（按需展开）

<details>
<summary><b>v4.16.0 更新亮点 & 长对话实战案例</b></summary>

- **选图与复用**　按用途、输入和控件推荐 2–3 种画法，可在入库前查重，并按需记录个人组件复用次数。检索可使用本机已有的 Ollama 模型，缺失时回退到关键词匹配。使用 `--offline` 可关闭模型调用。[检索与隐私说明](docs/discovery.md)
- **重点标注**　比例条和时间轴可标目标线，矩阵与热力图可突出关键格，对比表可标出胜出列。自定义图形新增箭头、虚线、圆角和加粗标签。

- **Orca v4.15.5** 默认随插件升级已安装的共享技能。更新前自动备份，保留本地修改和看板设置。首次接入仍需安装一次。
- **跨领域图解** 可按映射、重叠和排队等关系检索个人组件。现有模板无法表达关键关系时，Agent 可现场设计图解。
- **其他平台** 桌面 DSH 支持宿主 0.4.0-rc.1。DSH Go 修复同一会话中多语言画布互相覆盖的问题。Antigravity 0.2.1 为不兼容交互卡片的客户端提供文字摘要。
- **Orca v4.15.4** 目录首次加载失败时，切换组件页会保留原始错误。点击刷新会清除旧提示，重试失败时显示新错误。
- **Orca v4.15.3** 修复个人库中有 JSX 组件时侧栏列表空白的问题。已有组件可直接保留。
- **v4.15.2 四平台发布**。修正散点读数与导出重放，桌面 DSH 和 Antigravity 新增回答偏好与追问指引，DSH Go 首次提供预览包。
- **定位关联对话**：任务详情中支持复制会话 ID、聚焦已核实活动终端、一键打开工作树，并可本机预览及标记原提问、进展与验收依据。
- **优化图解设计与个人库成长开关**：在「设置 → Agent 回答」独立控制，默认开启；关闭后停止自动保存新组件。
- **可切换章节导览 & `pipeline` 泳道图**：基础组件扩充至 **44 个**，依赖图与证据矩阵共用同一组来源元数据。
- **DeepSeek Harness 长对话实拍**：[查看原图（算术张量几何 · 六图穿插）](docs/deepseek-harness-chat.png) · [英文版](docs/deepseek-harness-chat-en.png)

</details>

<details>
<summary><b>44 个内置组件与 14 个工作区体检视图速查</b></summary>

- **通用组件（28）**：标题、标记、条目、数值、比例条、星级、图标、区间、区间关系、比例乘积、二维选取、层级关系、中心关系、点阵、有序步骤、分步演示、折叠明细、标注示意图、独立清单、分类切换、前后对照、依赖矩阵、回答结构导览、处理管线、数值热力图、散点图、误差带、通用时间轴。
- **任务追踪（2）**：`task-tracker`（单范围）、`team-tracker`（团队），可在 Orca 设置页中分别独立开关。
- **工作区体检（14）**：`workspace-checkup` 总览 + 6 项理解视图 + 7 项优化视图，完整参数规范见[工作区检查指南](intelligent-ui/references/workspace-checkup/README.md)。
- **语法与选图参考**：[中文 JSX 语法](intelligent-ui/references/jsx.md) · [English JSX](intelligent-ui/references/jsx.en.md) · [用途索引](intelligent-ui/references/use-cases/README.md)

</details>

<details>
<summary><b>恢复预览、语言切换、PNG/SVG 导出与更新机制</b></summary>

- **追问显示了裸代码？** 在侧边栏展开「聊天显示了代码？粘贴恢复预览」，粘贴完整 JSX 或含 1–8 个 `ui` 围栏的回复即可本机预览（不保存模板、不改历史消息）。
- **语言切换**：侧边栏底部支持 **自动 / 中文 / English**，同步切换面板、帮助、控件、基础预览与 10 个示例；英文聊天可要求模型用英文标签绘制。
- **PNG / SVG 导出**：默认开启，导出当前交互状态；Orca 内联 HTML 使用带签名的本机回环链接（请勿分享该链接），关闭开关即停止下载服务。
- **更新检查**：自动检查默认关闭；手动检查走 GitHub 正式版 API（限流时回退发行页跳转核对），面板本身不自动替换插件代码。

</details>

<details>
<summary><b>本地文件与信任说明（含一键关闭任务看板命令）</b></summary>

- **关闭看板数据读取与保存**：升级和重装保留已有设置；首次安装默认开启快照保存、Todo Kanso 只读查询与 Orca 工作状态/原生事项读取。执行下方命令即可一次关闭三项（`all` 可替换为 `save`、`kanso` 或 `orca`）：
  ```sh
  node "$HOME/.agents/skills/intelligent-ui/scripts/orca-boards.mjs" configure all off
  ```

## 本地文件与信任

- **关联对话**。用户打开任务的关联对话、定位、预览或操作标记时才核对绑定。已知 Orca 会话 ID 时优先使用本机公开 CLI。状态查询可能附带最近回复，定位功能丢弃此字段，只展示简短标题、工作区及 ID。缺少提供方映射或稳定消息引用时，在本机严格只读打开 Orca 私有数据库 `agent-session-domain.db`，核实提供方、会话和工作区。预览、标记时读取可见的顶层用户及助手消息，每页最多 12 条，每条取首个文本块前 160 字，以及角色、时间、提问序号和修订信息。标记只存引用，面板不会把摘录发送给模型。公开 Orca Host API 覆盖相应能力后将迁移。
- **图解复用**。当前会话的 `chat-scratch` HTML 可能含图解源码、参数、状态和数据。仅在明确要求并指定本机会话 ID 后跨对话复用。来源目录只在本机严格只读访问，候选列表仅返回文件名和修改时间，可能含草稿。查看或导入选定图时读取图解配方，新图写入当前会话。命令输出与复用数据可能进入当前模型上下文或共享对话。启用 PNG/SVG 下载后，本机回环服务校验签名并读取相应 HTML。
- **看板与个人库**。任务查询可读取本机 Todo Kanso 绑定和 Orca 工作状态。快照、完成状态与标记引用保存在 `~/.agents/intelligent-ui/boards`。默认开启的图解设计功能可自动保存通用 JSX，关闭「设置 → Agent 回答 → 优化图解设计并积累个人组件」停止自动新增，已有组件仍可复用。分享前检查默认值，可在个人区移出并按需清理备份。更新检查会访问 GitHub。卸载插件后需另行清理本机组件和技能。
- 插件使用本机账户权限运行 Node 工作进程。共享 Skill 位于 `~/.agents/skills/intelligent-ui`，备份位于 `~/.agents/.orca-skill-backups`，本机模板位于 `~/.agents/intelligent-ui/components`，同一系统用户下跨会话可见。请勿导入对话原文、个人信息、脚本或私有数据。语法检查不能确保所有内容均已脱敏。
- 页面自包含，交互状态不回传。HTML 图解留在当前聊天目录，仍可能随聊天分享。停用或卸载插件不会移除用户选择安装的 Skill、链接、备份和模板。需要彻底移除时检查这些路径并仅清理自己安装的副本。
- 该社区项目独立于 Orca、DeepSeek 和 OpenAI。使用 Orca 的 MCP Apps 和内联 HTML 能力，不修改消息流。测试脚本位于 `test/`，可通过根目录 `package.json` 的 `npm run build`、`npm test`、`npm run test:browser`（发布 Orca 界面更新前在本机运行 Orca；需要时用 `ORCA_CLI_COMMAND` 指定 CLI 路径）、`npm run validate` 统一运行；更多开发和许可证说明见[英文说明](README.md)。

</details>

<details>
<summary><b>开发、测试与许可证</b></summary>

```sh
npm run build
npm test
npm run validate
```

根目录 `package.json` 零运行时依赖，离线解析器内置 Acorn 8.15.0 与 acorn-jsx 5.3.2。该社区项目独立于 Orca、DeepSeek 和 OpenAI，采用 [MIT 协议](LICENSE)。

</details>

---

<a id="智能社区与致谢"></a>

## 致谢与交流

感谢 [@Wabull](https://github.com/Wabull) 在 [PR #2](https://github.com/lyh20073/orca-intelligent-ui/pull/2)（用途指南）、[PR #3](https://github.com/lyh20073/orca-intelligent-ui/pull/3)（任务追踪组件）、[PR #4](https://github.com/lyh20073/orca-intelligent-ui/pull/4)（工作区体检）、[PR #5](https://github.com/lyh20073/orca-intelligent-ui/pull/5)（原生事项接入）与 [PR #7](https://github.com/lyh20073/orca-intelligent-ui/pull/7)（依赖图可读性建议）中的重要贡献。

- **QQ 讨论群**：`425540944`（欢迎分享组件示例、交流经验与功能建议）
- **引用与署名**：二开、集成或撰文介绍时欢迎附带链接 [lyh20073/orca-intelligent-ui](https://github.com/lyh20073/orca-intelligent-ui)。
