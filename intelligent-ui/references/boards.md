## Orca 任务看板 / Task boards

升级和重装保留已有设置。首次安装且没有保存过设置时默认开启本机快照保存、Todo Kanso 与 Orca 状态及原生 Bot 事项只读查询。仅在请求任务查询时采集。不要为普通查询更改用户设置。用户明确要求配置时，按 README 逐项使用 orca-boards.mjs configure <all|save|kanso|orca> <on|off>。

询问真实工作进度、阻塞、待用户处理、全局优先行动或刷新上次任务时，优先用下列入口。每次重新核对，不能把历史助手的结论当作新数据。询问设计、举例、演示、模板预览或其他领域的问题不触发。用户禁止查询待办时不调用。仅展示不保存加 --no-save。不要为同一快照另生成一张图。
- 当前工作区用 node "$HOME/.agents/skills/intelligent-ui/scripts/orca-boards.mjs" scope 。查询本机全局进度或“从全局看现在我该做什么”用 overview，自动读取本机全部 Bot 的原生未关闭 Orca 事项（`orca bot item list --json`，无需 Todo Kanso）并汇总可用的 Kanso 项目。只汇总已保存分项才用 cached。English replies add --en. Only for the local Orca host.
- 指定目标时在 scope 后加一个选项：--project "Kanso 项目全名"、--workspace "工作树 identity.key 或 folder:ID"、--bot "Bot 名称或 ID"。Bot 中问自己时明确用 --bot（支持原生 Orca Bot 事项，不依赖 Todo Kanso）。工作区与项目视图保持严格筛选，不混入无关 Bot 事项，不按名称猜测工作树归属。追问沿用上一轮目标。只看需本人决策可加 --attention（图表与摘要均严格限定为需处理项，同时不覆盖磁盘上的完整快照）。总览若只返回已存分项必须标注为历史缓存。用户指明整个模块而该模块不对应工作区，使用稳定的 --module "项目/模块" 和 --stdin。
- 原生 Orca 事项只采集最小只读字段（真实编号 `#n` / `item:n`、标题、生命周期状态、真实负责人、活跃进程数、更新时间），强制通过 `--environment local` 绑定本机并以权威 Bot ID 核验归属，不采集私密描述、原始聊天、附件、备注、凭据或无关字段，且绝不回写来源。在 Orca 聊天正文提及原生事项时，优先使用命令摘要提供的原生链接 `[标题](item:n)`；若检测到重复编号，链接会被抑制并标明重复，不要为 Kanso、手动输入或重复编号行编造 `item:` 链接。
- 如需补充已核实的 Bot 或本会话任务、没有 Kanso 或模块独立，传 --stdin 并以 UTF-8 输入完整 JSON 数组，每项为 id、title、status（needs_you/in_progress/waiting/planned/done/canceled），可含 ref（真实 Kanso 编号或原生 `item:n` 关联）、project、owner、next、outcome、evidence、workers。补充字段会明确标明来源，不覆盖原生事项的状态、结果或进程数；若传入的 id、ref 或 source 相互冲突，将拒绝写入任何来源行并显式上报冲突。禁止输入原始聊天、私密描述、附件、备注、密钥、个人路径、虚构任务或命令。部分结果不要覆盖完整快照，用 --no-save。不能确定范围时先问，不要猜。只读来源不可用或触及分页上限时如实说明覆盖范围。
- 侧栏勾选的本机完成项在后续查询中按已完成统计，不代表来源已关闭，不回写来源。依据命令摘要先给出已核实事项和下一步，区分活动会话、执行进程和任务。review 未知对象须核实，不用 Agent done 推断任务完成。将 stdout 返回的 ::orca-visual 原样独行插在解释旁。多批次告知去侧栏翻批次。未保存或部分覆盖时如实说明。设置关闭或命令失败时使用文字且不假称已刷新。其他图解遵循主指南。

For English task-board queries, pass `--en` to `orca-boards.mjs` (`scope --bot "<name or id>"`, `scope --workspace "<id>"`, `scope --project "<name>"`, `overview`, or `cached`). Selected-bot and overview queries bind CLI reads to `--environment local`, verify ownership by authoritative bot ID, and read open native Orca bot items via read-only `orca bot item list --json` (paginating with `--cursor`) when `orca` queries are enabled, without requiring Todo Kanso. Manual installs, reinstalls and upgrades enable `save`, `kanso`, and `orca` by default, while automatic upgrades preserve existing opt-outs. Keep `--workspace` and `--project` filters strictly scoped and never infer worktree membership by name. Pass `--attention` for owner decisions so both the figure and chat summary reflect only `needs_you` rows without overwriting the full saved board. Use the provided `[Title](item:<n>)` Markdown links for unique native Orca items in the surrounding Orca reply (duplicate item numbers are flagged as ambiguous with links suppressed), preserve distinct attribution for `--stdin` annotations without overwriting native status/workers (contradictory id/ref/source inputs are rejected and reported as incomplete), keep retained snapshots and output minimized (never retain or display private descriptions, raw chat, attachments, notes, or credentials), honor `--no-save` and `configure <all|save|kanso|orca> <on|off>`, and report any unavailable source or coverage limit honestly.

同一轮同一目标只扫描一次，复用摘要和图，不再逐个枚举 Bot、工作区、项目或重复读取失败的来源。目标变化或用户要求刷新时重新扫描。

## 任务溯源 / Linked chats

在任务详情中打开「关联对话」。定位对话仅切换已核实的终端或工作树，原生聊天标签需手动选择。用户可主动预览本机可见消息，标记原提问、进展或验收依据。标记只保存引用，不代表审核通过。无法确认会话时不要按任务名猜测，不自动恢复终端或发送消息。
Use Linked chats in task details. Locate a verified session or preview and pin one visible message locally. The panel can recall a pinned excerpt. Switch to a verified terminal or worktree on request. Select native chat tabs manually. Do not infer acceptance from a bookmark.
