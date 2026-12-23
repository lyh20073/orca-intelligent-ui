# Dot 评审报告：Intelligent UI 产品与技术路线

- 来源：Dot（4 位内部 GPT-6.2 Astra · Ultra 子代理独立评审，主代理综合）
- 评审日期：2026-12-23 UTC
- 评审基线：[`main@0534bb15128b230b70dfce91cffc3ffcb2237ac6`](https://github.com/lyh20073/orca-intelligent-ui/tree/0534bb15128b230b70dfce91cffc3ffcb2237ac6)
- 当时主线版本：4.15.2-rc.1（PR #9 已合并）；正式 Release：4.15.1。
- 状态：**只读评审、候选路线，不代表已经实现或测得收益。** 本文不包含私人工作区数据、真实任务内容、凭据或其他仓库资料。

## 1. 总体判断

现有项目已有 44 个内置组件、个人模板库、局部编辑、跨会话复用、任务看板、批量图解和证据视图。下一阶段不宜只以组件数量为目标，而应把交互图解扩展为可低成本生成、可脱离模型编辑、可复核的分析与任务协作界面。

四个评审方向分别是 UI/UX 与组件、生成效率、Orca 任务协同、长期架构与生态。下文整合重复项，并显式区分已实现功能与新提议。

## 2. UI 与组件：从静态说明到交互分析

| 优先级 | 方向 | 新能力和实际效果 | 最小验收 |
| --- | --- | --- | --- |
| P0 | 有类型的比较表 | 科学计数法、有效位、单位和数值差。例：2.0e-3 到 1.5e-3 可显示 Δ=-5e-4；不是把版本号、编号强行转成数字。 | e/E、负指数、空值、不同单位、零分母、字符串版本号；未测、未知、零观测错误彼此区分。 |
| P0 | 无需 AI 的参数编辑器和命名变体 | 用户在侧栏直接改标题、阈值、图例、显示系列等显式参数，另存为不同展示版本。现有 CLI delta 编辑、历史/状态是可复用基础，不重复实现。 | 本地预览、撤销、重开，原图不变；零模型调用、零网络请求；改变单位标签不等同数据转换。 |
| P1 | 图表－表格－明细联动 | 在一份有界数据中使用稳定行 ID；点击某个点，表格与证据定位到同一条记录。现有 Plot 按 x 数值选择、Table 按 active 高亮，不是通用数据行双向联动。 | 重复 x、乱序、过滤、缺值、移除选中行、键盘导航、导出复核；不能错选另一组同 x 的记录。 |
| P1 | 密集图的可访问性 | 散点图、热图以一个 Tab 入口、方向键导航、可听读数和数据表替代大量顺序焦点。 | 键盘、触屏、小窗口、黑白显示；数据更新后焦点保持合理。 |
| P1 | 意图找图与最小配方 | 描述需求即推荐跨类别候选，说明需要的数据、支持的交互和何时不必画图。 | 中英文语义场景、无适合候选、禁用 tracker 时不推荐、保留原创 JSX。 |
| P2 | 原生静态 SVG（先 Plot） | 现有 SVG 含 HTML foreignObject；提供纯 SVG 轴、图例、选中点等，便于专业绘图编辑和出版。 | 不含 foreignObject；与原图核对刻度、误差带、单位、选择；实测 Word/PowerPoint/Inkscape 兼容后才声称支持。 |

相关源码：[Plot](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/plot.mjs#L172-L198)、[Table 与 Comparison](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/runtime.mjs#L899-L955)、[导出](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/export.mjs#L73-L96)、[局部编辑协议](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/references/edits.md)。

## 3. AI 生成 UI：降低必要上下文、重抄数据和工具往返

### 3.1 实测/源码回放与边界

现有 44 项内置目录的整条查询子串匹配，在启用 tracking、无个人组件的确定性源码回放中：

| 查询/输出 | 观测值 |
| --- | ---: |
| 进度 | 3 项 |
| 进度如何 / show progress | 0 项 |
| workspace：14 个完整示例 | 18,614 UTF-8 B |
| 相同 14 项只返回 ID、标题、来源 | 1,104 UTF-8 B |
| 空查询简表 | 2,787 UTF-8 B |
| SKILL.md | 8,404 UTF-8 B |
| 用途索引 | 7,183 UTF-8 B |
| 24 个意图指南合计 | 26,980 UTF-8 B |

这些指南已按需读取，不应相加视为每轮消耗；字节数不是实际 Token 或成本。旧基准的 tokens 为 null，冷 CLI 时间也不等于 AI 生成耗时。

### 3.2 优化候选

1. **本地确定性意图路由**。双语同义词、词拆分、适用条件和必填字段，优先返回 top 3；选定 ID 再取完整示例。保留原创受限 JSX、纯文字和无候选路径，不增一次模型调用。
2. **共享类型化数据集**。单轮已授权的 CSV/JSON/stdin 只输入一次；图、比较表、明细共同引用，声明只映射列和单位。现有 track.sources 只是元数据，不主动读取文件；不得将 ref 当作读取授权。先做有界数据和稳定 ID，避免缺失、重复或乱序被错误映射。
3. **非原生 MCP 批量图解**。CLI 已能批量 1–8 图并局部重试；非原生 MCP 单图一次 Node 子进程。可新增 visual_render_many，四图工具调用从 4 次降为 1 次，但不承诺四倍速度。保持独立落点、结构化错误和部分成功；原生卡片另行评估。
4. **个人库检索索引**。先查 ID、摘要、依赖，选中或修改之后才完整编译；通过空库、50/200 模板剖析再决定缓存。依赖变化、同名模板、宿主设置和用户隔离必须正确失效。
5. **宿主实际能力清单**。以安装件及宿主握手确定支持、降级、未知，不能把主线的组件数当作已安装版本的能力。返回最小必要说明。

验收：基于已有 35 条人工任务及中英文同义问法离线回放，分别测命中率、首轮正确率、无必要绘图率、数据错配、声明/工具输出字节、工具往返、冷/热渲染时间。真正的 Token、耗时只有在同模型同配置的授权对照中测量，不能预先承诺额度减少比例。

来源：[library.mjs](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/library.mjs#L42-L97)、[MCP](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/scripts/mcp.mjs#L80-L112)、[验收题](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/docs/acceptance-414.md)、[benchmark](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/test/benchmark.mjs)。

## 4. Orca 深度适配：工作进展与验收中心

已有单 Bot/团队 tracker、Tasks、快照、证据、依赖图和 14 个工作区视图。Orca 本身也有 Items、Needs you 等功能。新的目标是让用户快速知道自上次查看以来发生了什么、哪些确实完成、哪些等待人工验收，不再重复建设一个看板。

| 阶段 | 能力 | 实现条件与验收 |
| --- | --- | --- |
| P0 | 无模型刷新选定范围 + 差异摘要 | 复用已有 scan() 采集，单范围单次并发；显示最后成功时间、覆盖完整性和稳定 ID 差异。现有五秒本地快照 stamp 检查保持轻量，绝不改成高频 CLI 扫描。缺席只表示“不在开放列表”，不能推断完成；部分数据不覆盖完整快照。关闭保存时零落盘，模型调用、上游写入均为零。 |
| P1 | 完成验收单 | 源任务状态、工作量/停止条件、正式结果、证据、人工验收分开。合成示例：1 个任务、6 个进程；45/100 错误目标不是时间完成 45%；中止也可能已有部分有效结果。只有已知分母才显示对应进度，来源未确认时标 Unknown。 |
| P1 | 可选活动提示 | 公开 agents.list / agent.status.changed 仅作会话活动提示和刷新脏标记，合并重复事件，面板关闭/断线解绑；活动 pane done 不等于 Item 完成，更不等于验收。没有可靠 ID 不猜关联。 |
| P2 | Run→Task→Dispatch 执行尝试树 | 按 taskId / dispatchId 区分任务与派发重试。复用依赖图与详情；优先官方只读 task-list / dispatch-show，能力缺失则显式导入快照。不得用可能消费邮箱的 orchestration check 做监控；不启动、批准、重试或关闭任务。 |
| P2 | 可复核交接卡 | 用户选定后导出 ID、来源类型、时间、计量、完成条件与证据摘要；区分源关闭、本地手工勾选、用户中止、来源不可读；默认不夹带聊天摘录、用户数据或本机定位信息。 |

现有 scan 支持可注入读传输、Bot item 读取按 Bot/分页展开；应先做手动刷新，再在有实际用户价值和权限时考虑事件订阅。公开 Host API 的 agents.list 只提供有限任务描述；agent.status.changed 是会话状态，不是任务完成通知。上游扩展 [#63021](https://github.com/stablyai/orca/issues/63021) / [PR #63131](https://github.com/stablyai/orca/pull/63131) 在评审时仍不是已发布的稳定生产契约；不得据此声称实时 Items 能力。DSH、Antigravity、导出图在能力不足时保留固定时间戳的只读快照。

另有低成本 Linux 兼容性待验：非 Windows 默认执行 orca，官方 Linux CLI 命令为 orca-ide。不是已经在用户设备复现的故障。统一探测入口，保留显式配置，并确认目标确为 Orca CLI。

来源：[扫描入口](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/scripts/orca-boards.mjs#L820-L847)、[本地 stamp](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/plugin/layout.html#L895-L901)、[Host API](https://github.com/stablyai/orca/blob/c8fecc7869c364120d9b0c0b45bdf128e4a5a538/docs/reference/plugin-host-api.md#L185-L201)、[Orchestration model](https://orca.dev/docs/cli/orchestration#core-model)。

## 5. 长期架构与生态

- **原子模板包**：已有嵌套依赖排序，当前仍需逐件导入/导出。提供含版本、依赖和通用默认值的离线包，预览重名冲突；预检全部通过后一次写入，不覆盖已有模板，不留下半套。默认不打包当前实例数据、选中值或私有路径。
- **纯浏览器编译/渲染接口**：不是重新造共享引擎。当前 compiler 顶层依赖 Node fs/crypto，DSH 构建用提取和替换编译器源码适配浏览器。分离无 IO 的 compile(spec, registry)、mount/dispose 与平台授权/读写。先以 checklist、comparison、timeline、scatter 做同输入合约测试，再扩展其他宿主；宿主特有导航、权限仍属宿主。
- **发布件能力契约**：同一测试涵盖支持、旧版、无 UI 三分支，失败降级必须保留主要数值、单位和解释；离线模拟与真实宿主验收分开。
- **暂缓**：公开组件市场、全新 DSL、跨宿主默认后台扫描。先验证离线包交换价值，避免重复模型学习成本及不必要的数据收集。

来源：[依赖排序](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/library.mjs#L134-L172)、[compiler](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/intelligent-ui/engine/compiler.mjs#L1-L15)、[DSH build](https://github.com/lyh20073/orca-intelligent-ui/blob/0534bb1/dsh/build.mjs#L45-L69)。

## 6. 推荐实施节奏

| 阶段 | 交付重点 | 验收门槛 |
| --- | --- | --- |
| 第一阶段 | 意图检索、免 AI 参数编辑、任务手动刷新 + 变化摘要、科学计数法 | 关键交互零模型调用；保留现有 JSX 和模板能力；合成任务完整/空/不完整数据正确处理。 |
| 第二阶段 | 共享数据集、图表表格联动、验收单、完整模板包 | 数据与原行一一对应，导入可预检和回滚；重复 ID、同名、错误和不完整结果不误报。 |
| 第三阶段 | 活动指示、执行尝试树、原生 SVG，提升可访问性 | 宿主能力验证、只读、可降级；真实浏览器/宿主分别验证。 |
| 长期 | 纯浏览器核心和跨宿主能力契约 | 以四个代表性组件先实现稳定合约，不一口气抽离所有组件。 |

优先推荐“本地免 AI 的智能组件选择及编辑”和“变化摘要、完成证据”两条。先独立交付小功能，测量价值，再重构。以上均为 Dot 评审意见，不是版本发布或已批准的开发路线。
