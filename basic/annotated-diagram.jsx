<UI title={title}>
  <Param name="title" value="标注示意图"/>
  <Param name="diagramLabel" value="四阶段带编号标注的流程示意图"/>
  <Param name="choiceLabel" value="选择标注说明"/>
  <Param name="options" value="1 · 输入|2 · 处理|3 · 校验|4 · 输出"/>
  <Param name="start" value={0}/>
  <Param name="tone" value={1}/>
  <Param name="showFeedback" value={1}/>
  <Param name="feedbackLabel" value="未通过时返回调整"/>
  <Param name="note" value="切换上方编号可高亮对应模块并查看说明。"/>
  <Param name="n1" value="输入"/>
  <Param name="n2" value="处理"/>
  <Param name="n3" value="校验"/>
  <Param name="n4" value="输出"/>
  <Param name="t1" value="接收输入"/>
  <Param name="t2" value="结构化处理"/>
  <Param name="t3" value="条件校验"/>
  <Param name="t4" value="输出交付"/>
  <Param name="d1" value="收集原始请求与必要参数，确认边界是否齐全。"/>
  <Param name="d2" value="按既定步骤转换、归纳或计算中间结果。"/>
  <Param name="d3" value="对照预期规则核查完整性；若不满足则退回上一环节。"/>
  <Param name="d4" value="整理为清晰可读的最终结果，并注明假设与限制。"/>
  <State name="sel" initial={start}/>
  <Diagram width={460} height={168} label={diagramLabel}>
    <Line x1={110} y1={86} x2={126} y2={86} color={5} opacity={0.55} stroke={1.6}/>
    <Line x1={222} y1={86} x2={238} y2={86} color={5} opacity={0.55} stroke={1.6}/>
    <Line x1={334} y1={86} x2={350} y2={86} color={5} opacity={0.55} stroke={1.6}/>
    <Line x1={62} y1={sel===0?38:35} x2={62} y2={58} color={sel===0?tone:5} opacity={sel===0?1:0.4} stroke={sel===0?2.2:1.2}/>
    <Line x1={174} y1={sel===1?38:35} x2={174} y2={58} color={sel===1?tone:5} opacity={sel===1?1:0.4} stroke={sel===1?2.2:1.2}/>
    <Line x1={286} y1={sel===2?38:35} x2={286} y2={58} color={sel===2?tone:5} opacity={sel===2?1:0.4} stroke={sel===2?2.2:1.2}/>
    <Line x1={398} y1={sel===3?38:35} x2={398} y2={58} color={sel===3?tone:5} opacity={sel===3?1:0.4} stroke={sel===3?2.2:1.2}/>
    <Rect x={14} y={58} width={96} height={56} color={sel===0?tone:5} opacity={sel===0?0.24:0.1}/>
    <Rect x={126} y={58} width={96} height={56} color={sel===1?tone:5} opacity={sel===1?0.24:0.1}/>
    <Rect x={238} y={58} width={96} height={56} color={sel===2?tone:5} opacity={sel===2?0.24:0.1}/>
    <Rect x={350} y={58} width={96} height={56} color={sel===3?tone:5} opacity={sel===3?0.24:0.1}/>
    <Line x1={14} y1={58} x2={110} y2={58} color={sel===0?tone:5} opacity={sel===0?1:0.35} stroke={sel===0?3:1.2}/>
    <Line x1={126} y1={58} x2={222} y2={58} color={sel===1?tone:5} opacity={sel===1?1:0.35} stroke={sel===1?3:1.2}/>
    <Line x1={238} y1={58} x2={334} y2={58} color={sel===2?tone:5} opacity={sel===2?1:0.35} stroke={sel===2?3:1.2}/>
    <Line x1={350} y1={58} x2={446} y2={58} color={sel===3?tone:5} opacity={sel===3?1:0.35} stroke={sel===3?3:1.2}/>
    <Label x={62} y={86} text={n1} color={0} opacity={sel===0?1:0.8} size={13}/>
    <Label x={174} y={86} text={n2} color={0} opacity={sel===1?1:0.8} size={13}/>
    <Label x={286} y={86} text={n3} color={0} opacity={sel===2?1:0.8} size={13}/>
    <Label x={398} y={86} text={n4} color={0} opacity={sel===3?1:0.8} size={13}/>
    <Dot x={62} y={24} r={sel===0?14:11} color={sel===0?tone:5} opacity={sel===0?0.34:0.14}/>
    <Dot x={174} y={24} r={sel===1?14:11} color={sel===1?tone:5} opacity={sel===1?0.34:0.14}/>
    <Dot x={286} y={24} r={sel===2?14:11} color={sel===2?tone:5} opacity={sel===2?0.34:0.14}/>
    <Dot x={398} y={24} r={sel===3?14:11} color={sel===3?tone:5} opacity={sel===3?0.34:0.14}/>
    <Label x={62} y={24} text={1} color={0} opacity={1} size={sel===0?13:12}/>
    <Label x={174} y={24} text={2} color={0} opacity={1} size={sel===1?13:12}/>
    <Label x={286} y={24} text={3} color={0} opacity={1} size={sel===2?13:12}/>
    <Label x={398} y={24} text={4} color={0} opacity={1} size={sel===3?13:12}/>
    <Dot x={286} y={114} r={2.5} color={sel===1||sel===2?tone:5} opacity={showFeedback>0?0.75:0} anchor="fb3"/>
    <Dot x={174} y={114} r={2.5} color={sel===1||sel===2?tone:5} opacity={showFeedback>0?0.75:0} anchor="fb2"/>
    <Arc from="fb3" to="fb2" rise={-22} color={sel===1||sel===2?tone:5} opacity={showFeedback>0?(sel===1||sel===2?0.95:0.4):0} stroke={1.6}/>
    <Label x={230} y={150} text={feedbackLabel} color={0} opacity={showFeedback>0?0.78:0} size={11}/>
  </Diagram>
  <Choice bind="sel" label={choiceLabel} options={options}/>
  <Box>
    <Row>
      <Badge color={tone}>{sel+1}</Badge>
      <Show when={sel===0}><Heading>{t1}</Heading></Show>
      <Show when={sel===1}><Heading>{t2}</Heading></Show>
      <Show when={sel===2}><Heading>{t3}</Heading></Show>
      <Show when={sel===3}><Heading>{t4}</Heading></Show>
    </Row>
    <Show when={sel===0}><Text>{d1}</Text></Show>
    <Show when={sel===1}><Text>{d2}</Text></Show>
    <Show when={sel===2}><Text>{d3}</Text></Show>
    <Show when={sel===3}><Text>{d4}</Text></Show>
  </Box>
  <Note>{note}</Note>
</UI>
