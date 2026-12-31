# Intelligent UI 4.16.0 · 组件发现与设计

原三类目录 general、tracking、workspace 只负责浏览。检索按同一个问题给模型二到三种画法，读者默认只看到选中的一幅图。类别限制只查内置组件。未命中模板也能按场景使用原生图形绘制。

## 使用

在库根目录运行以下 PowerShell 命令。输入通用关系词，省去人名、项目、数据和原话。

```powershell
$r = 'intelligent-ui/scripts/render.mjs'
node $r --recommend '滑动窗口' --control Slider
node $r --recommend '容量不足时的顺延+前后对比' --offline
node $r --recommend '数值' --bind amount
node $r --list interval-relation
node $r --check-design new-view generic.jsx --offline
node $r --similar interval-relation
node $r --review
```

- choices 展示不同画法。template 给出已有 ID，draw 给出建议布局与原生元素，需另写受限 JSX。hits 是按分数排序的相关模板，最多五个。检索分数不代表适配概率。同一问题有多处难点时最多用两个加号隔开，groups 分别保留每个需求的结果。
- action 供模型参考。reuse 为复用，extend 为补画缺失部分，compose 为组合，adapt 为借鉴结构后重新设计，create 为原创。查询不需要图时应继续用文字。命中模板也必须复核其输入、约束和是否能呈现关键关系。
- control 按控件名筛选，bind 按数值参数名筛选，星号表示存在可联动输入。input、layout、change 匹配对应描述，exclude 按明确记录的限制或不适用场景排除。未知限制需要人工判断。子组件内部状态不能反写父级。
- 新组件可在根 UI 中填写 purpose、concepts、contexts、limits、layout、input、changes、avoid、pairs。只填通用短语。declared 表示显式提供的字段。未标注的个人组件从标题、控件、关系和结构推断，无法得知的保留为空。不会改写旧 JSX。check-design 做入库前检查，完全重复返回 kept，近似仅建议。归档或修改组件后按内容重新识别。
- 允许记录时，Orca 使用 --reply --compact --record-reuse，DSH 或 Antigravity 使用 --compose file.jsx --record-reuse 或 --use ID --record-reuse。个人模板在一幅图中反复出现只计一次。统计的是生成或编译成功，无法证明用户看过图或认可效果。--review 将三次及以上的内容列为人工复核候选。检查通用性、边界和相似项后再提炼。不会自动修改或删除模板。

## 本机运行与隐私

--list 不调用模型。--recommend、--similar 和 --check-design 只向 127.0.0.1:11434 查找本机已安装的 qwen3-embedding:0.6b。未安装、不可用或超时会回退本机词项匹配。不会自动安装模型。--offline 或环境变量 IUI_EMBEDDING=off 禁止调用模型。禁止保存时使用离线方式，不加 --record-reuse，不做入库。

本机模型只接收抽象查询和通用描述。请勿在检索词或标注中写入隐私信息。模板源代码、参数默认值和图中原始数据不作为向量输入。文档向量缓存在 ~/.agents/intelligent-ui/discovery-v1 下，文件键随模型和描述变化。查询向量不落盘。可选复用记录仅写按模板内容摘要命名的计数文件。清除此目录会丢失计数，向量可重新生成。模型自身日志设置由本地服务管理。

## Host integration

Orca and Antigravity accept visual_list with recommend=true, a generic query, optional offline=true and the filters above. For similar=true pass a template ID. DSH Desktop and DSH Go use the host library.mjs. The Go viewer does not run an embedding model. A draw choice is a recipe for original restricted JSX, never a registered component ID. Respect no-save requests. Existing --list calls keep their deterministic lookup behavior.

## Verification

Run node plugin/build.mjs, npm test and the four package builds. The discovery tests exercise all 44 built-ins, unknowns, shared-state constraints, offline mode, a mock loopback provider, cache invalidation, opt-in reuse, deduplication and the recommendation response. Live model recall and end-to-end host UI coverage require separate checks.
