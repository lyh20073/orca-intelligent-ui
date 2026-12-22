<UI title="散点图">
  <Param name="label" value="实测值"/>
  <Param name="xLabel" value="输入"/>
  <Param name="yLabel" value="输出"/>
  <Param name="points" value="[[1,1.8],[3,3.4],[2,2.2],[2,3.3],[4,5.1],[5,4.8],[6,6.5],[7,6.9],[8,7.6],[9,8.8]]"/>
  <Param name="xMin" value={0}/>
  <Param name="xMax" value={10}/>
  <Param name="yMin" value={0}/>
  <Param name="yMax" value={10}/>
  <Plot xMin={xMin} xMax={xMax} yMin={yMin} yMax={yMax} xLabel={xLabel} yLabel={yLabel}><Scatter label={label} points={points}/></Plot>
</UI>
