<UI title={title}>
  <Param name="title" value="依赖矩阵"/>
  <Param name="caption" value="示例 · 点击单元格核对前置条件"/>
  <Param name="nodes" value="批准通知|确认范围|发通知|更新文档"/>
  <Param name="edges" value="1>3;2>3;2>4"/>
  <Param name="relations" value='{"nodes":["approve","scope","notice","doc"],"links":[{"from":"approve","to":"notice","state":"blocked","evidence":"通知需要签批","status":"verified","source":"示例回执 1","at":"10:00"},{"from":"scope","to":"notice","state":"blocked","evidence":"发送前先确认范围","status":"verified","source":"示例回执 2","at":"10:01"},{"from":"scope","to":"doc","state":"blocked","evidence":"文档仅需范围确认","status":"verified","source":"示例回执 3","at":"10:02"}]}'/>
  <Graph label={caption} nodes={nodes} edges={edges} relations={relations} matrixOnly/>
</UI>
