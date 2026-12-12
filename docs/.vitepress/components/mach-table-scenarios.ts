export const scenarios = [
  {
    id: 'remote-workbench',
    label: '远程分页',
    title: '远程订单协同',
    source: 'useRemoteWorkbench.ts',
    checks: [
      { effect: '在「订单台账」翻到下一页。订单行随页码变化，查询总条数保持一致。', api: ['useMachTableQuery()', 'bindings'] },
      { effect: '点击订单行，在「明细字段方案」切换交付明细和质量追溯，查看对应的列和数据。', api: ['row-clicked', 'column-defs'] },
    ],
  },
  {
    id: 'sales-orders',
    label: '主从联动与录入',
    title: '销售订单协同',
    source: 'index.vue',
    checks: [
      { effect: '点击订单行，切换「商品明细」和「收款安排」，核对当前订单的金额。', api: ['row-clicked', 'row-key'] },
      { effect: '在可编辑订单中双击商品数量，输入新值后按回车，检查表下方的数量汇总。', api: ['editable', 'cell-value-changed'] },
    ],
  },
  {
    id: 'production-plan',
    label: '拖拽排产',
    title: '生产计划调度',
    source: 'index.vue',
    checks: [
      { effect: '选中全部产线并清除筛选，拖动「待下达」计划的手柄，在同产线、同浇次内调整顺序。', api: ['dragColumn()', 'rowDragPolicy'] },
      { effect: '松开手柄后查看台账的新顺序。跨浇次拖动时，计划保留原位。', api: ['row-drag-end', 'api.rows.forEach()'] },
    ],
  },
  {
    id: 'shipping',
    label: '勾选联动计算',
    title: '发运协同指挥台',
    source: 'useShippingAllocation.ts',
    checks: [
      { effect: '选一笔「待配载」任务，在「库存匹配」勾选批次，核对已选批数、重量和计划量。', api: ['selectionColumn()', 'selectedRows'] },
      { effect: '切换到另一笔待配载任务，之前的勾选会清空。已生成装车单的任务展示只读配载记录。', api: ['row-selection', 'api.selection.clear()'] },
    ],
  },
  {
    id: 'production-actual',
    label: '异常值与只读对照',
    title: '炉次实绩记录',
    source: 'options.ts',
    checks: [
      { effect: '进入成分区域，查看「关联实绩对照」中的多张紧凑只读表。', api: ['preset="detail"', 'column-defs'] },
      { effect: '在「内控标准核对」查看实测值、核对结果和偏差标识，再点「仅看成分偏差」。', api: ['valueGetter', 'valueFormatter', 'row-style-rules'] },
    ],
  },
  {
    id: 'production-matrix',
    label: '范围操作与撤销',
    title: '酸洗检测矩阵',
    source: 'data.ts',
    checks: [
      { effect: '框选一块检测格，再点工具栏的「复制选区」。', api: ['enable-range-selection', 'api.io.copyRange()'] },
      { effect: '给一个未取样的格子填写结果，核对表尾「已取样/总项」的变化，再点「撤销」。', api: ['api.editing.undo()', 'summaryMethod'] },
    ],
  },
] as const
