<UI title={title}>
  <Param name="title" value="处理管线"/>
  <Param name="caption" value="选择路径或阶段查看说明"/>
  <Param name="nodes" value="实时请求|批量文件|统一接入|格式校验|结果交付|异常队列"/>
  <Param name="edges" value="1>3;2>3;3>4;4>5;4>6"/>
  <Param name="lanes" value="来源|接入|处理|输出"/>
  <Param name="modes" value="实时处理|批量处理|校验失败"/>
  <Param name="routes" value="1,3,4,5;2,3,4,5;1,3,4,6"/>
  <Param name="descriptions" value="单条输入~接收一条请求，并分配请求编号。;文件导入~逐批读取文件，记录每批的行数。;字段映射~统一字段结构并保留来源。;必填项与类型~检查每个字段，区分通过和失败的记录。;正常路径~返回校验通过的记录及处理时间。;失败旁路~保留异常记录和失败原因，供修正后重新提交。"/>
  <Graph layout="pipeline" label={caption} nodes={nodes} edges={edges} labels={lanes} panels={descriptions} options={modes} rows={routes}/>
</UI>
