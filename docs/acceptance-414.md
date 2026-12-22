# Intelligent UI 4.14.0-rc.4 本机验收

本候选版包含 4.13 科学绘图和 4.14 多轮交互，继承 [4.12 任务溯源与诊断](acceptance-412.md)。正式发布前只有本机安装。通用区有 22 个组件，另有 2 个任务跟踪和 14 个工作区分析组件。

## RC4 关系与排程验收

只在本机安装 Orca 插件和共享技能。吸收 Wabull 的 PR #7（2030fb36）中排程文字和关系可读性的改进，保留原关系图与明细联动。既有聊天文件仍使用原渲染器，请生成新图再检查。

1. **关系联动**。用 [模拟审批数据](../test/fixtures/relations.json) 生成 workspace-decision-backlog。选择「确认范围」，应高亮两行，影响 2 项、立即解锁 1 项、仍受阻 1 项。选择「批准通知」只能影响 1 项，立即解锁为 0。选择「独立审批」只有对应行高亮。点「发通知」查看两项直接前置条件。再次点击取消。
2. **局部更新**。选中「确认范围」，复制状态，要求按稳定 ID 交换前两个选项的位置。新图仍应选中「确认范围」。同名项目按 ID 区分。旧图没有稳定 ID 时只按唯一标签匹配。结构化输入见[关系证据](../intelligent-ui/references/workspace-checkup/README.md)。
3. **依据**。把一个 link 的 status 改成 stale，原连线应隐藏并提示过期，立即解锁和仍受阻显示未知。推测线只有设为 inferred 并显式允许 allowInferred 才显示为虚线。已核实代表输入提供了核实标记、来源和摘要，插件不会自行核实外部材料。
4. **排程**。要求用 workspace-automation-timeline 绘制同一时区 23:30 开始的 1 小时、午夜起的 24 小时和 01:00 起的 1 秒任务，隐藏明细。检查 +1d、24:00、秒级时长和原有重叠统计。未观测与确认无任务应分开显示。
5. **真实任务**。在已有会话绑定的看板任务展开「关联对话」，选择「诊断交接」。应关闭弹窗，进入帮助并选中「委派偏差」，显示任务、Agent 和时间。可以改选其余五类诊断，只有手动复制并发送才会触发分析。图上来源引用是文字，不执行操作。

## 科学绘图

打开侧栏「组件 → 基础 → 通用组件」。依次选取以下示例。图中的数值仅供演示。

| 组件 | 应观察到的行为 |
| --- | --- |
| 数值热力图 heatmap | 选择单元格，下方显示行列、数值和单位。窄屏时标签保持对齐。 |
| 散点图 scatter | 相同横坐标处可以出现多个点，点之间没有连线。 |
| 误差带 error-band | 中心线及上下界围成的带状区域能同时显示。 |
| 通用时间轴 timeline | 同一时间轴上显示并行区间和里程碑，点击每行可读起止时间。 |

可在对话中要求把散点、参考线和误差带放在同一坐标系，明确指定数据和区间含义。检查 PNG、SVG 导出时的图例和颜色。详见[绘图语法](../intelligent-ui/references/jsx.md)。

## 在 Orca 正文图上验收多轮交互

1. 在安装新版后生成两张图，如一张热力图和一张时间轴。提出「只把第二张图里的交付时间从 9 h 移到 10 h」。预期只生成一张新时间轴。先前两张图不变。
2. 选中热力图右下格，点击图下「复制状态」并把内容粘贴给同一会话的 Agent，请它保留选中格并改图名。若宿主限制剪贴板，按提示手动复制选中的文本。确认新图仍选中对应格。
3. 用 `node --test test/figures.test.mjs` 验证跨会话引用拒绝、原始文件不变、非法状态拒绝及三图仅重试第二图。或按[局部修改指南](../intelligent-ui/references/edits.md)使用 CLI。

复制状态不包含聊天文本、跟踪搜索词或实时控件监听。图解声明和显式传入的参数作为压缩数据随本会话的 HTML 文件保留。清理文件会使引用失效。分享完整 HTML 前请检查内容，分享外观可仅导出图片。旧版文件、原生卡片、独立网页和旧版 body JSON 无此编辑机制。其他宿主只验证共用绘图代码，未在本机替换其安装。

## Local acceptance

Open Components → Basic → General and try the four new templates. In Orca inline chat, change one figure and confirm the previous files stay intact. Copy state from an interactive figure and explicitly paste it into the same chat to restore its controls. See the [edit protocol](../intelligent-ui/references/edits.md) and [plot syntax](../intelligent-ui/references/jsx.en.md).

## RC2 增量更新

先生成两张图，给其中一张关联一组已授权的数据。只修改这组数据，再说“更新数据”。应仅返回受影响的图，未改变的数据不产生新文件。对同一个旧版分别修改两次，索引应保留两个分支。明确引用另一个本机会话时，可在当前对话独立修改导入的图。来源不可读时应明确说明。自定义脚本生成的旧图可能要先转换，详情见[复用指南](../intelligent-ui/references/edits.md)。
