<UI title="误差带">
  <Param name="label" value="中心值与上下界"/>
  <Param name="xLabel" value="时间 (s)"/>
  <Param name="yLabel" value="响应值"/>
  <Param name="points" value="[[0,2,1,3],[1,4,2.5,5],[2,5,3,6],[3,4.5,3,6],[4,7,6,9]]"/>
  <Param name="xMin" value={0}/>
  <Param name="xMax" value={4}/>
  <Param name="yMin" value={0}/>
  <Param name="yMax" value={10}/>
  <Plot xMin={xMin} xMax={xMax} yMin={yMin} yMax={yMax} xLabel={xLabel} yLabel={yLabel}><ErrorBand label={label} points={points}/></Plot>
</UI>
