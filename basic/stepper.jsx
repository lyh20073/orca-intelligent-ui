<UI title={title}>
  <Param name="title" value="分步演示"/>
  <Param name="intro" value="点击上一步、下一步或拖动滑块，逐步查看当前内容。"/>
  <Param name="total" value={4}/>
  <Param name="start" value={1}/>
  <Param name="tone" value={1}/>
  <Param name="progressLabel" value="当前进度"/>
  <Param name="stepLabel" value="当前步骤"/>
  <Param name="prevLabel" value="上一步"/>
  <Param name="nextLabel" value="下一步"/>
  <Param name="resetLabel" value="回到首步"/>
  <Param name="stepMid" value=" / "/>
  <Param name="s1" value="明确问题"/>
  <Param name="s2" value="拆解条件"/>
  <Param name="s3" value="执行验证"/>
  <Param name="s4" value="总结结论"/>
  <Param name="s5" value="记录复盘"/>
  <Param name="d1" value="先写清目标对象、预期结果与不处理的范围。"/>
  <Param name="d2" value="把已知约束、输入来源和关键假设逐条分开。"/>
  <Param name="d3" value="按最小可行步骤执行，并记录可核对的中间结果。"/>
  <Param name="d4" value="对照最初目标检查输出，注明仍存在的局限。"/>
  <Param name="d5" value="保留复现步骤与关键参数，方便后续复用。"/>
  <State name="step" initial={start}/>
  <Text>{intro}</Text>
  <Band label={progressLabel} value={step} max={total} cells={total} color={tone} fraction slim/>
  <Box>
    <Row>
      <Badge color={tone}>{step+stepMid+total}</Badge>
      <Show when={step===1}><Heading>{s1}</Heading></Show>
      <Show when={step===2}><Heading>{s2}</Heading></Show>
      <Show when={step===3}><Heading>{s3}</Heading></Show>
      <Show when={step===4}><Heading>{s4}</Heading></Show>
      <Show when={step===5}><Heading>{s5}</Heading></Show>
    </Row>
    <Show when={step===1}><Text>{d1}</Text></Show>
    <Show when={step===2}><Text>{d2}</Text></Show>
    <Show when={step===3}><Text>{d3}</Text></Show>
    <Show when={step===4}><Text>{d4}</Text></Show>
    <Show when={step===5}><Text>{d5}</Text></Show>
  </Box>
  <Slider bind="step" label={stepLabel} min={1} max={total} step={1} ticks/>
  <Row>
    <Button bind="step" value={step>1?step-1:0/0} label={prevLabel}/>
    <Button bind="step" value={step<total?step+1:0/0} label={nextLabel}/>
    <Reset label={resetLabel}/>
  </Row>
  <Show when={total<=2}>
    <Steps done={step}><Text>{s1}</Text><Text>{s2}</Text></Steps>
  </Show>
  <Show when={total===3}>
    <Steps done={step}><Text>{s1}</Text><Text>{s2}</Text><Text>{s3}</Text></Steps>
  </Show>
  <Show when={total===4}>
    <Steps done={step}><Text>{s1}</Text><Text>{s2}</Text><Text>{s3}</Text><Text>{s4}</Text></Steps>
  </Show>
  <Show when={total>=5}>
    <Steps done={step}><Text>{s1}</Text><Text>{s2}</Text><Text>{s3}</Text><Text>{s4}</Text><Text>{s5}</Text></Steps>
  </Show>
</UI>
