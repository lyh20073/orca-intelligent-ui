<UI title={title}>
  <Param name="title" value="回答结构导览"/>
  <Param name="intro" value="选择章节，预览关键内容。"/>
  <Param name="sectionCount" value={4}/>
  <Param name="showDetails" value={1}/>
  <Param name="countSuffix" value=" 节"/>
  <Param name="tone" value={1}/>
  <Param name="note" value="仅作结构导览，不包含页内跳转。"/>
  <Param name="s1" value="1. 问题与范围"/>
  <Param name="s2" value="2. 核心结论"/>
  <Param name="s3" value="3. 依据与取舍"/>
  <Param name="s4" value="4. 下一步建议"/>
  <Param name="s5" value="5. 局限与假设"/>
  <Param name="s6" value="6. 补充说明"/>
  <Param name="d1" value="界定讨论对象、目标与已知边界。"/>
  <Param name="d2" value="用一句话概括当前最主要的发现或建议。"/>
  <Param name="d3" value="列出支持结论的关键证据及不同方案的利弊。"/>
  <Param name="d4" value="说明可直接执行的后续动作与检查条件。"/>
  <Param name="d5" value="标出尚缺数据、未验证假设及适用范围。"/>
  <Param name="d6" value="补充背景术语、备选路径或其他参考信息。"/>
  <Param name="badges" value="-"/>
  <Param name="briefs" value="-"/>
  <Let name="n" value={min(6,max(2,floor(sectionCount)))}/>
  <Row>
    <Badge color={tone}>{n+countSuffix}</Badge>
    <Text>{intro}</Text>
  </Row>
  <Guide initial={sectionCount} details={showDetails} labels={badges} options={briefs}>
    <Fold label={s1}><Text>{d1}</Text></Fold>
    <Fold label={s2}><Text>{d2}</Text></Fold>
    <Fold label={s3}><Text>{d3}</Text></Fold>
    <Fold label={s4}><Text>{d4}</Text></Fold>
    <Fold label={s5}><Text>{d5}</Text></Fold>
    <Fold label={s6}><Text>{d6}</Text></Fold>
  </Guide>
  <Show when={showDetails>0}><Note>{note}</Note></Show>
</UI>
