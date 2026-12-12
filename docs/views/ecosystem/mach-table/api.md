---
description: MachTable Vue 使用示例与 API。查看 Props 默认值、列定义、事件参数、实例方法和插槽。
pageClass: mach-doc
outline: 2
---

# MachTable API 参考

在 Vue 3 中用 `MachTable` 渲染订单列表、可编辑台账和宽表。页面提供列定义和行数据，用事件接收选择或编辑结果，用实例方法执行清空、刷新和导出。

## 接入速查 {#basic-usage}

按场景看真实页面的操作和 API，再复制最小接入代码。[RobotAdmin 实战场景](./getting-started#demo) · [最小 Vue 接入代码](./getting-started#install)

| 场景 | 传什么 | 怎么拿结果 |
| --- | --- | --- |
| 显示本地列表 | `row-data`、`column-defs`、`row-key` | `@row-clicked` 取 `rowNode.data` |
| 勾选或批量处理 | `selectionColumn()`、`row-selection="multiple"` | `@selection-changed` 取 `selectedRows` |
| 自定义状态列 | `#cell-status="{ value }"` | 在插槽内使用字段值 |
| 服务端分页 | `useMachTableQuery()` 提供的 `bindings` | `request` 返回当前页及总数 |

## 组件属性 {#props}

表格中的默认值来自内核。项目配置了全局默认值或 `preset` 时，显式传入的 prop 优先。Vue 模板使用表中的 kebab-case 名称，TypeScript 配置用 camelCase。

| 属性 | 类型 | 默认与行为 |
| --- | --- | --- |
| `column-defs` | `VueColumnDefinition<Row>[] \| null` | `[]`。普通列、分组列和选择列统一配置在这里。 |
| `row-data` | `Row[] \| null` | `[]`。本地分页传全量行，服务端分页传当前页。 |
| `row-key` | `FieldPath<Row> \| ((row: Row) => string \| number)` | 未设置。远程分页、选择和行更新使用唯一且稳定的业务键，如 `id`。 |
| `default-col-def` | `Partial<ColDef<Row>>` | 默认居中、允许排序、缩放和移动，最小宽度 `80`。列自己的配置可覆盖。 |
| `column-layout` | `'auto' \| 'normal' \| 'fit'` | `'auto'`。结合列的 `width`、`minWidth`、`flex` 决定布局。 |
| `enable-column-resize` | `boolean` | `false`。开启表格级列宽拖动，仍受列的 `resizable` 约束。 |
| `size` | `'compact' \| 'normal' \| 'large'` | `'normal'`，行高 `36`、表头高 `40`，可用 `row-height`、`header-height` 覆盖。 |
| `striped-rows` / `theme` | `boolean` / `'light' \| 'dark' \| 'auto'` | `false` / `'light'`。控制斑马纹和主题。 |
| `row-selection` | `'none' \| 'single' \| 'multiple'` | `'none'`。开启后可通过 `selectionColumn()` 显示选择列。 |
| `select-on-row-click` | `boolean` | `true`。设为 `false` 可将行点击和勾选操作分开。 |
| `row-style-rules` | `readonly RowStyleRule<Row>[]` | 未设置。按行数据命中规则后应用样式，例如突出成分偏差。 |
| `row-drag-policy` | `RowDragPolicy<Row>` | 未设置。配合拖拽列，用 `canDrag` 和 `canDrop` 判断哪些行可调整。 |
| `enable-range-selection` | `boolean` | `false`。开启单元格范围选择。 |
| `show-summary` / `summary-method` | `boolean` / `GridOptions<Row>['summaryMethod']` | `false` / 未设置。按需开启表尾汇总，并计算每列内容。 |
| `pagination` | `boolean \| PaginationConfig` | 默认本地分页，每页 `20` 条。设为 `false` 关闭，或传 `mode: 'server'` 和分页状态。 |
| `loading` / `error` | `boolean` / `unknown` | `false` / `null`。控制加载和错误状态。 |
| `overlay-error-template` | `OverlayTemplate` | `''`。可传文本、DOM 节点或返回对应内容的函数。 |
| `preset` | `string \| readonly string[] \| false` | 未传时使用全局默认预设。`false` 忽略预设。 |
| `grid-class-name` / `grid-aria-label` | `string` | 网格内部的类名与可访问名称。外层用 Vue 的 `class` 和 `style`。 |

## 列配置 {#columns}

| 字段 | 类型或取值 | 使用场景 |
| --- | --- | --- |
| `field`、`colId`、`headerName` | 行字段路径、列 ID、表头文字 | `field` 读取行数据，`colId` 提供稳定身份。操作列可用独立 `colId`。 |
| `width`、`minWidth`、`maxWidth`、`flex` | `number` | 固定宽度、宽度边界或余量分配。 |
| `pinned`、`align` | `'left' \| 'right'`、`'left' \| 'center' \| 'right'` | 固定列、对齐单元格。 |
| `sortable`、`filter` | `boolean`、`boolean \| 'text' \| 'number' \| 'date' \| 'set'` | 启用排序和指定筛选器。 |
| `valueGetter`、`valueFormatter` | `(params) => value`、`(params) => string` | 派生原始值和格式化显示值。 |
| `render` | `(row, params) => VNodeChild` | 在 Vue 列配置中渲染复合内容。也可用对应列的插槽。 |
| `editable`、`cellEditor` | `boolean \| (params) => boolean`、编辑器 | 开启表格内编辑。复杂编辑可用 `#editor-列ID`。 |
| `children` | 子列定义数组 | 跟随组的 `headerName` 生成分组表头。 |
| `selectionColumn()`、`dragColumn()` | 特殊列定义 | 在列定义中加上选择框或行拖拽手柄，并配合表格的行选择配置或拖拽策略使用。 |

下面是一项可加到 `defineVueColumns<Order>()` 中的编辑列。双击单元格编辑，保存时按行键提交业务接口。[编辑和批量保存](./recipes)

```ts
{ field: 'quantity', headerName: '数量', editable: true, cellEditor: 'number' }
```

## 事件 {#events}

Vue 事件接收一个对象，公共字段为 `type` 和 `api`。Core 用 `api.on('selectionChanged', fn)` 订阅同一事件，返回取消函数。

| Vue 事件 | 触发时机 | 常用参数 |
| --- | --- | --- |
| `grid-ready` | 网格就绪 | `{ api }` |
| `selection-changed` | 选择结果或所选行快照变化 | `{ selectedRows, selectedNodes, source? }` |
| `row-clicked` / `row-double-clicked` | 点击或双击记录行 | `{ rowNode, rowIndex, event }` |
| `cell-clicked` | 点击单元格 | `{ rowNode, rowIndex, column, colDef, value, event }` |
| `sort-changed` | 排序模型变化 | `{ sortModel }` |
| `filter-changed` | 筛选模型变化 | `{ filterModel, advancedFilterModel }` |
| `pagination-changed` | 分页状态变化 | `{ page, pageSize, pageCount, total, source? }`，页码从 `1` 开始。 |
| `cell-value-changed` | 单元格值修改后 | `{ oldValue, newValue, data, rowNode, rowIndex, column, colDef }` |
| `row-drag-end` | 行拖拽结束 | `{ rowNode, fromIndex, targetIndex, applied }`，`applied` 表示网格已应用移动。 |
| `grid-error` | 网格执行遇到错误 | `{ code, error, source, context? }` |

## 实例方法 {#methods}

模板 ref 暴露 `getApi(): GridApi<Row> | null`、`getResolvedConfig(): GridOptions<Row>` 和 `explainOption(key)`。使用 `useMachTable<Row>()` 时，在模板绑定 `:ref="table.ref"`，在脚本中通过 `table.api.value` 调用。挂载前 API 为 `null`，网格完成首次布局后 `ready.value` 为 `true`。

`useMachTable<Row>({ selection: true })` 另外提供响应式的 `selectedRows`。发运工作台用它在勾选批次时更新配载统计。[查看勾选联动](./getting-started#scene-shipping)

| 方法 | 参数与返回值 | 用途 |
| --- | --- | --- |
| `api.selection.getRows()` / `clear()` | `Row[]` / `void` | 读已选记录、清空选择。 |
| `api.rows.getById(id)` | `string → RowNode<Row> \| undefined` | 用行 ID 定位记录。 |
| `api.rows.forEach(callback)` | `(node, index) => void` | 遍历网格行。排产工作台用它读取拖拽生效后的顺序。 |
| `api.rows.transact(transaction)` | `RowTransaction<Row> → void` | 按事务批量新增、修改和删除行。 |
| `api.pagination.setPage(page)` | `number → void` | 跳至指定页，页码从 `1` 开始。 |
| `api.filtering.setQuickText(text)` | `string \| null \| undefined → void` | 设置全局快速搜索。 |
| `api.editing.getChanges()` / `save(handler)` | `GridChange<Row>[]` / `Promise<GridBatchSaveResult<Row>>` | 读取变更、交由业务保存函数处理。 |
| `api.editing.undo()` / `redo()` | `boolean` | 撤销或重做编辑，返回本次操作是否成功。 |
| `api.selection.getRange()` / `api.io.copyRange()` | `GridCellRange \| null` / `Promise<boolean>` | 读取当前单元格范围、复制选区。 |
| `api.columns.fit(width?)` | `number? → void` | 按可用宽度调整列。 |
| `api.io.exportCsv(params?)` | `CsvExportParams? → string` | 返回 CSV 文本。可选仅导出已选行、加 BOM 或修改分隔符。下载由调用方处理。 |

## 插槽 {#slots}

指定列时，插槽后缀用 `colId`，未设置时用 `field`。例如 `field: 'status'` 对应 `#cell-status`。

| 插槽 | 作用域参数 | 用途 |
| --- | --- | --- |
| `cell-列ID` / `cell` | `CellRendererParams<Row>`，常用 `value`、`data`、`rowIndex`、`api` | 自定义单元格，或提供通用渲染。 |
| `header-列ID` / `header` | `HeaderComponentParams<Row>` | 自定义表头。 |
| `editor-列ID` / `editor` | `value`、`setValue(value)`、`commit()`、`cancel()` 等 | 自定义编辑控件。 |
| `actions` | `CellRendererParams<Row>` | 渲染列 ID 为 `op` 的操作列。 |
| `detail` | `DetailRowRendererParams<Row>` | 渲染主从详情，结合 `master-detail` 开启。 |
| `loading` / `empty` | 无 | 自定义加载和空列表占位。错误占位用 `overlay-error-template`。 |

## 原生与 React {#core-and-react}

Core 通过 `createGrid(host, options)` 使用同一套数据、列定义和领域 API。React 适配器按 camelCase 传 props，事件用 `onSelectionChanged` 等回调。[原生与 React 接入](./getting-started)

完整签名见仓库的 [GridOptions](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/grid-options.md) · [ColDef](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/col-def.md) · [GridApi](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/grid-api.md) · [Events](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/events.md) · [Exports](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/exports.md)。
