# Restricted JSX quick reference

Optional short hints include layout, input, changes, avoid and pairs. Only bindings support parent numeric expressions. Use --recommend with short generic concepts, never raw chat or private values. Combine up to three aspects with +. Use --offline for no-save or offline requests. Confirm input, limits, avoid and bindings. Missing information is unknown. Reuse only complete matches, extend missing parts, compose independent views, adapt a related structure or create from scratch. A high score cannot override a missing constraint. Check --check-design id generic.jsx before saving. Near matches are suggestions only. Use --similar ID and --review to identify repeated, transferable designs.

When saving a reusable component with --save-designed or --save, the root UI may include short generic hints such as purpose="Trace movement" concepts="spillover|capacity" contexts="pagination|packing" limits="Two batches". Each field accepts up to 72 characters of letters, numbers, spaces, hyphens and | separators. Omit these attributes from render and compose inputs. Never include private details. Space-separated search terms must all match. Treat discovery.related as suggestions and verify applicability.

Use one UI root with a title. JSX here is data. Never include JS statements, property access, event handlers, arbitrary HTML, remote URLs, or scripts. Use text nodes inside Text, Heading, Badge, or Note. Keep labels short and put the takeaway in the surrounding answer. The example below uses illustrative data.

```jsx
<UI title="Delivery">
  <State name="step" initial={2}/>
  <State name="visible" initial={1}/>
  <Slider bind="step" label="Step" min={0} max={10} step={0.1}/>
  <Toggle bind="visible" label="Model"/>
  <Plot xMin={0} xMax={10} yMin={0} yMax={12} bind="step">
    <Series label="Data" points={[[1,3],[4,7],[9,2]]}/>
    <Area label="Estimate" y={x} when={visible}/>
  </Plot>
  <Use id="metric" caption="Double" amount={step*2}/>
  <Plot xMin={0} xMax={3} yMin={0} yMax={10}>
    <Bar label="Accepted" points={[[1,3],[2,4]]} stack/>
    <Bar label="Pending" points={[[1,2],[2,4]]} stack/>
  </Plot>
  <Graph nodes="Start|A|B|End" edges="1>2;1>3;2>4;3>4" label="Pipeline" active={round(step)}/>
  <Sequence nodes="Client|Queue|Server" edges="1>2:send;2>3:read;3>1:reply" label="Messages"/>
  <Table label="State" columns="Job|Status" rows="A|Done;B|Pending" active={2} filter/>
</UI>
```

- Declare numeric State before use. Bind exactly one Slider (min, max, optional step), Choice (zero-based, pipe-separated options), or Toggle (0 or 1) per controlled state. Use Let for derived values, Show when={condition} for groups, Reset for defaults. Arithmetic, comparisons, ternaries, sin, cos, sqrt, abs, min, max, pow, round and log10 are supported. Use pi and e. Reserve x for sampling.
- Plot needs fixed xMin, xMax, yMin and yMax. Up to five layers. Curve takes y={sin(x)}. Series takes strictly increasing literal [x,y] pairs. Cursor values snap to the closest sample per series. Bar uses aligned points and a linear scale containing zero. Use stack on every bar for signed stacks. Area takes either points or y. All layers support when. Use logY only for positive data.
- Graph and Sequence take 2–12 short names separated by | and up to 32 directed edges separated by semicolons. Number nodes from 1. Labels after a colon are optional. Graph handles splits, joins and cycles. Sequence orders messages from top to bottom. active highlights a node or message by its one-based index.
- Table uses | for cells and ; for rows (up to 80 by 10). The filter flag enables local search. active selects an original row starting at 1. Provide a label. Use Band for a part of a fixed whole, Flow steps="A|B|C" for a chain, and Grid, Box, Row or Stack to group content.
- For custom geometry use Diagram with width, height and label. Children may be Dot, Line, Label, Rect, Trace or Arc. Color numbers 1–5 match Legend / Key swatches. Use consistent units and define the arrows.
- Use can reference either library. Allow up to 16 references across four levels with no cycles. Disambiguate with basic: or personal:. A numeric display input can read outer state or a derived expression. Text, ranges and initial values stay static. Child state is isolated. Keep personal template references out of shared messages.
- Use PNG for slides or SVG for browser viewing. Both export the current view. SVG uses foreignObject and requires a compatible viewer.

## Local checks, browsing and differences

- Checklist accepts 1–80 pipe-separated items. Optional checked gives one 0 or 1 per item. Omit it or use "none" to start empty. Pending-only filtering and list reset affect this list alone. A check is never an external approval.
- Tabs accepts 2–12 pipe-separated options and one element per option. Wrap groups in Stack. Alternatively use panels with semicolon-separated text. The optional initial index starts at 0. Keep essential comparisons visible outside panels.
- Comparison takes three column names and up to 80 rows. Use | for cells and ; for rows. Differences compare trimmed text. Add delta for comparable decimal quantities only, with units in the row name. Δ is right minus left, rounded for display. Use the raw values for exact readings. The comparison template enables delta. Omit delta in direct JSX for identifiers and categories.
- Each control has a visible label. Use direct JSX with localized labels or supply parameters to checklist, tabs and comparison. This example is illustrative.

```jsx
<UI title="Release rehearsal">
  <Checklist label="Local rehearsal" items="Copy|Layout|Links" checked="101"/>
  <Tabs label="Help" options="Layout|Links">
    <Text>Try a narrow screen.</Text>
    <Text>Check each destination.</Text>
  </Tabs>
  <Comparison label="Two builds" columns="Metric|Previous|Current" rows="Time (s)|7|5;Checks|12|12" delta/>
</UI>
```

## Task and team trackers

- When `mode` is omitted, providing `bots` selects team mode. Explicit `single` still validates `bots` and counts it toward the input limits, while hiding its roster. Team-wide unassigned counts describe the supplied rows before filtering, including when a snapshot has a larger declared `total`.

- `TaskTracker` displays a static, read-only task snapshot for a single bot (`mode="single"`, template `task-tracker`) or a whole team (`mode="team"`, template `team-tracker`). It never polls live sources, runs actions, or embeds clickable external URLs; place native links in the surrounding reply.
- Required attributes: `scope`, `updated`, and `items` (up to 200 semicolon-separated rows / 36,864 chars in Orca and DeepSeek Harness, or `"none"` for a zero state; Antigravity caps the entire `visual_render` JSX `source` at 32,768 chars before compilation). Each row uses pipe-separated fields: `id|status|title|outcome|owner|ref|next|evidence|workers` (3–9 fields; trailing optional fields may be omitted; escape literal `|` as `\|`, `;` as `\;`, and literal `\` as `\\` when needed before separators or in UNC `\\` paths—a single `\` before any other character is kept literally).
- Allowed statuses: `needs_you`, `in_progress`, `waiting`, `planned`, `done`, `canceled`. Each task `#id` must be unique and is counted once even when `workers` (0–99) is greater than 1; active workers are summed separately. Exceeding input limits rejects clearly rather than silently dropping items; optional `total` (integer ≥ listed tasks) explicitly labels an incomplete scope when only a subset is supplied.
- Team mode accepts `bots` (up to 64 semicolon-separated entries / 4,096 chars like `Studio;Archive|paused`, or `"none"`) and optional `pageSize` (1–50, default 7), adding bot selection, a Bots roster with empty/paused states, per-row owners, search, and paging (with first/last controls beyond 2 pages). General `Param` strings remain capped at 512 chars; larger bounds apply only to `Param`s bound exclusively to `TaskTracker` `items` or `bots`. Optional `labels` overrides the 6 pipe-separated status labels; `footnote` overrides the snapshot note; bare `search` enables search in single mode.

```jsx
<UI title="Studio · Tasks">
  <TaskTracker
    scope="Studio · Open + closed today"
    updated="Example · 9:00 AM"
    items="101|needs_you|Approve poster|Two drafts ready|Studio||Pick option A or B|Drafts uploaded|0;102|in_progress|Book room|Venue checking dates|Studio|Issue example/events#23|Confirm Friday slot|Two venues queried|2"
  />
</UI>
```

## Scientific plots

Use `heatmap`, `scatter`, `error-band` or `timeline` as templates or combine the following elements. Numeric rows can be JSX arrays or JSON array strings via Param. Use up to 2,500 points or cells in a figure.

- `<Heatmap label="Latency" rows="A|B" columns="1|2" values={[[0,4],[3,5]]} unit="ms"/>` uses a rectangular matrix, up to 80 rows and 48 columns. Optional min and max must include every value. Use common bounds for comparison.
- Inside Plot, `<Scatter label="Data" points={[[2,4],[1,2],[1,3]]}/>` allows repeated x values and draws unconnected points. `<ErrorBand label="Range" points={[[1,3,2,4],[2,5,3,6]]}/>` requires at least two [x, center, lower, upper] rows, increasing x and ordered bounds. All y values must be positive for logY. Use supplied intervals and specify their meaning.
- `<Timeline label="Schedule" items="A|0|3;B|1|4;Review|4|4" unit="h"/>` uses up to 80 numeric start/end intervals on one time axis. Equal endpoints mark a milestone. Give the time origin and units.

### Graph / 依赖与证据

Use one set of nodes, edges and relations for the diagram, matrix and expandable sources. Keep prerequisite nodes first. link.status describes the evidence, link.state describes the prerequisite (blocked, met, running, failed, unknown). Missing state is unknown. Only met satisfies a prerequisite. Incomplete evidence cannot establish immediate unlocks. A verified dependency can already be met. For a matrix alone use dependency-matrix or Graph matrixOnly with relations. 关系已核实和前提已满足是两个独立判断。保留来源、时间和依据，按下游任务去重，切勿把未知当作受阻或已满足。

### Outline and pipeline / 导览与泳道

For outline, set sectionCount (2–6), s1…s6 and corresponding d1…d6. Set showDetails to 0 for titles only. Optional badges and briefs use | in section order. Use real metrics or omit badges. 只在卡片内预览章节，不能跳转正文。

Use pipeline for staged processes. nodes and lanes use |. Edges use 1-based indices. Separate descriptions with semicolons, one per node, with an optional short label before ~. Each mode names one route of comma-separated node indices. Each hop must be an existing edge. For a custom Graph set layout="pipeline", labels for lane names, panels for descriptions, options for mode titles and rows for routes. Omit options and rows together for free exploration. Use plain Graph for cycles, skipped stages or evidence matrices.

    {"use":"pipeline","params":{"title":"Request paths","caption":"Select a route","nodes":"Input|Check|Accept|Reject","edges":"1>2;2>3;2>4","lanes":"Source|Validation|Result","descriptions":"Read data;Test type;Save record;Return reason","modes":"Valid|Invalid","routes":"1,2,3;1,2,4"}}

## Focus the first view

Show the verdict, winner and gap, threshold or result cell in the initial static view. Pair Diagram with Metric or Badge when the mechanism hides the result. Keep fixed answers static and both states together side by side or stacked. Reserve Slider or Choice for exploring continuous changes, thresholds or sensitivity. Use a neutral background, one primary color and one contrasting accent.

- Heatmap and Matrix take 1-based `highlight="1,2;2,1"` cells. Matrix accepts pipe-separated rows and columns matching the pattern. Heatmap uses a fixed center within min and max for a symmetric diverging scale.
- Timeline and Comparison take 1-based `highlight="1,3"` rows (comma or semicolon). Each highlight list allows 64 entries. Heatmap and Timeline start unselected. Click again to clear. Timeline target is a fixed reference time.
- Comparison winner="1" or "2" emphasizes the corresponding value column. Band target accepts expressions in [0, max] with an optional static targetLabel.
- Rect and Dot accept stroke (width), strokeColor, dashed and fill opacity via opacity. Rect also accepts rx. Line and Arc accept dashed and arrow. Label accepts bold, pill and align="start", "middle" or "end".

```jsx
<UI title="Capacity">
  <Badge>Within limit</Badge>
  <Metric label="Remaining" value={2}/>
  <Diagram width={200} height={32} label="8 of 10 slots used">
    <Rect x={5} y={4} width={190} height={24} rx={4} stroke={2} color={1} opacity={0.1}/>
    <Rect x={5} y={4} width={152} height={24} rx={4} color={1}/>
  </Diagram>
</UI>
```
