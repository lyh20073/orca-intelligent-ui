# Intelligent UI 4.12.0-rc.1 本机验收

本次将三个阶段合为一个本机候选版，基线为 4.10.0。没有新增后台扫描、推送或远程服务。

## 1　项目筛选与快照保护

- 使用前 60 个字符相同、后缀不同的两个项目。分别筛选时应只出现各自的任务。旧快照中正好 60 个字符的项目名可能丢失过后缀，面板会提示重新查询。原任务仍在未筛选的列表中。
- 本机完成标记不改变 Todo Kanso。来源已经取消或完成时以来源为准。
- 运行 `node --test test/trace.test.mjs`，用临时数据验证损坏快照不会被覆盖。不要损坏实际看板做测试。
- 在设置中核对插件与共享技能的版本。构建面板时校验版本，升级前验证共享技能指纹。

## 2　任务溯源

1. 在任务总览或分项展开有真实绑定的任务，点「关联对话」。没有本机匹配时不按标题猜测。
2. 在预览中检查消息时间与可见提问编号，选择原提问、进展或验收依据。每类可存一个引用。重新打开面板，查看、替换或移除标记。单凭标记不代表任务已通过验收。
3. 点击「定位对话」可复制会话 ID，核实后可切换终端或工作树，手动选择原生聊天标签。插件不发送消息。Orca 暂无本次可用的单条消息跳转接口，按时间和短摘录在面板核对即可。

此入口依赖 Windows 本机的 Orca 1.4.319 会话索引和内部导航接口，以及支持 node:sqlite 的 Node.js。Kanso 适配 Codex、Antigravity 的本地历史绑定。Orca 原生事项按编号和唯一身份复核关联。跨主机、歧义或已失效的绑定不打开。预览按需读取每页至多 12 条消息，每条取首个文本块开头至多 160 个字符。编号按当前会话记录中可见的顶层用户提问统计。所存引用包括会话摘要标识、消息标识、修订和时间，不复制聊天正文。

## 3　工作区诊断与基准

- 「帮助 → 工作区诊断」可选规则未生效、没有跟进、委派偏差、耗时瓶颈、反复审查、用量与成本。仅生成可复制的问题。回到任务展开详情，点「诊断此任务」会直接打开同一栏并附上任务信息。清除任务后确认问题变为工作区范围。
- 将问题交给 Agent 后，按 [诊断指南](../intelligent-ui/references/workspace-audit.md) 核对证据、可能原因、未知项与可撤销的验证办法。没有真实用量时不估算账单。
- 在仓库根目录运行 `npm run benchmark`。9000K、Node.js 24.19.0 上一次五次冷启动采样的中位数如下。耗时仅作本机参考。

| 测项 | 结果 | 中位耗时 |
| --- | --- | --- |
| 精简索引 | 34 项，2,189 字节 | 80 ms |
| 完整索引 | 34 项，22,634 字节 | 83 ms |
| 单图 | 1 幅 | 84 ms |
| 批量 | 4 幅 | 93 ms |

合成看板用重复 Bot 输入检查去重，4 次查询均不同。字节数仅代表索引输出体积。基准不调用模型，不测 Token 或真实端到端等待时间。

## Local acceptance

Check project filters and local completion overrides, then open a linked task under Tasks. Preview and bookmark a message. Reopen the panel and verify the excerpt. Locate chat offers a session ID and, when verified, a terminal or worktree switch. Select native chat tabs manually. Help → Workspace diagnosis offers six read-only prompts. Diagnose task opens the same section with a task selected. Copying a prompt does not run it. Run `npm test` and `npm run benchmark` from the repository root.
