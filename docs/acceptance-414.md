# Intelligent UI 4.14.0-rc.2 本机验收

本候选版包含 4.13 科学绘图和 4.14 多轮交互，继承 [4.12 任务溯源与诊断](acceptance-412.md)。正式发布前只有本机安装。通用区有 22 个组件，另有 2 个任务跟踪和 14 个工作区分析组件。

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
