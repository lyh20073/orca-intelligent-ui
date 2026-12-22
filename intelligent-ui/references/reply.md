**多发几次，不一定让更多人收到通知。** 例如一组有 24 人，第一轮只选 6 人。

```ui
<UI title="初始覆盖">
  <Legend><Key color={1} label="收到通知"/><Key mark="empty" label="未收到"/></Legend>
  <Band label="收到通知的人" value={6} max={24} cells={24} unit=" 人"/>
</UI>
```

**如果一直选同一批人呢？** 每轮都会多发 6 条，但收到通知的始终是那 6 人。

```ui
<UI title="重复发送">
  <State name="m" initial={2}/>
  <Choice label="轮数" options="1 轮|2 轮|3 轮" bind="m"/>
  <Text>每条箭头对应一次发送，虚框表示还没发送的轮次。</Text>
  <Flow from="同一批 6 人" to="第 1 轮|第 2 轮|第 3 轮" active={m+1}/>
  <Grid><Metric label="发送次数" value={6*(m+1)}/><Metric label="覆盖人数" value={6}/></Grid>
</UI>
```

**同样发 18 条，能覆盖多少人？** 每人只发一次，就能把范围扩大到原来的三倍。

```ui
<UI title="固定 18 条通知">
  <Legend><Key color={1} label="收到通知"/><Key mark="empty" label="未收到"/></Legend>
  <Band label="每人 3 条" value={6} max={24} cells={24} unit=" 人"/>
  <Band label="每人 1 条" value={18} max={24} cells={24} unit=" 人"/>
</UI>
```

如果目的是提高每个收件人至少读到一次的概率，还要考虑漏读率和各次漏读是否相关。单靠覆盖人数无法决定哪种安排更好。

## 分段说明与导览 / Long explanations

按 --policy 分别判断两项。organize 开启时，用读者的问题分段。依赖关系用图或矩阵，精确值用表，变化过程用 stepper，对照解释用 annotated-diagram，次要依据用 detail-list。正文保留结论、关键因果、风险和适用边界。折叠不等于省略来源。

outline 开启且分析涉及至少三个相互关联的主题、推导或多阶段方案时，先用一句话说明结论，紧接一幅导览。用真实章节替换全部可见示例。导览不控制正文跳转。短答、代码、局部追问和纯文字请求跳过。

    {"use":"outline","params":{"title":"故障定位","intro":"按排查顺序阅读","sectionCount":3,"showDetails":0,"s1":"哪些请求超时","s2":"如何排除网络延迟","s3":"何时回滚"}}

Or use --reply --compact --guided. The first directive is the outline when the draft contains 3–6 distinct top-level Markdown ## headings (each up to 160 characters) outside fences. Do not combine with an explicit outline. Use --guided only on the first draft and keep flags and headings stable for retries. For more topics, group them under a few meaningful headings. Never hide critical evidence or combine unrelated figures just to fit a batch.
