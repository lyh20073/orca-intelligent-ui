<UI title={title}>
  <Param name="title" value="折叠明细"/>
  <Param name="intro" value="点击条目查看详细说明，默认收起以保持界面简洁。"/>
  <Param name="itemCount" value={3}/>
  <Param name="showMeta" value={1}/>
  <Param name="countSuffix" value=" 条"/>
  <Param name="tone" value={1}/>
  <Param name="note" value="默认折叠全部明细，按需逐条展开。"/>
  <Param name="t1" value="条目一 · 核心说明"/>
  <Param name="t2" value="条目二 · 适用条件"/>
  <Param name="t3" value="条目三 · 边界情况"/>
  <Param name="t4" value="条目四 · 替代方案"/>
  <Param name="t5" value="条目五 · 补充备注"/>
  <Param name="d1" value="简要记录该条目的核心事实、参数或判断依据。"/>
  <Param name="d2" value="说明结论成立的前提环境、输入范围或依赖条件。"/>
  <Param name="d3" value="列出可能出现的异常、例外情形或退化处理方式。"/>
  <Param name="d4" value="比较可选的替代做法及其各自的成本与收益。"/>
  <Param name="d5" value="补充背景记录、命名约定或待确认事项。"/>
  <Param name="m1" value="依据：已核对示例记录"/>
  <Param name="m2" value="范围：通用场景"/>
  <Param name="m3" value="提示：超出范围需重新核查"/>
  <Param name="m4" value="状态：备选参考"/>
  <Param name="m5" value="状态：补充信息"/>
  <Let name="n" value={min(5,max(2,floor(itemCount)))}/>
  <Row>
    <Badge color={tone}>{n+countSuffix}</Badge>
    <Text>{intro}</Text>
  </Row>
  <Fold label={t1}>
    <Text>{d1}</Text>
    <Show when={showMeta>0}><Note>{m1}</Note></Show>
  </Fold>
  <Fold label={t2}>
    <Text>{d2}</Text>
    <Show when={showMeta>0}><Note>{m2}</Note></Show>
  </Fold>
  <Show when={n>=3}>
    <Fold label={t3}>
      <Text>{d3}</Text>
      <Show when={showMeta>0}><Note>{m3}</Note></Show>
    </Fold>
  </Show>
  <Show when={n>=4}>
    <Fold label={t4}>
      <Text>{d4}</Text>
      <Show when={showMeta>0}><Note>{m4}</Note></Show>
    </Fold>
  </Show>
  <Show when={n>=5}>
    <Fold label={t5}>
      <Text>{d5}</Text>
      <Show when={showMeta>0}><Note>{m5}</Note></Show>
    </Fold>
  </Show>
  <Note>{note}</Note>
</UI>
