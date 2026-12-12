---
description: "MachTable 高频场景食谱：服务端分页与跨页选择（useMachTableQuery）、单元格/整行编辑与批量保存冲突、树形懒加载、分组聚合、主从明细嵌套子表、XLSX 导入导出、状态持久化…"
pageClass: mach-doc
outline: 2
---

# MachTable 场景示例

遇到跨页选择、批量修改、主从表或 Excel 导出时，找到对应场景，再展开代码。主从联动和远程分页也可以在[RobotAdmin 远程订单协同](./getting-started#demo)体验。

## 服务端分页、排序与跨页选择 {#_1-服务端分页、排序与跨页选择}

[查看远程订单协同实战](./getting-started#scene-remote-workbench)

`useMachTableQuery`（`/workflows` 子入口）管理分页、排序、筛选和跨页选择。接口接收当前请求的参数及取消信号，返回当前页记录和匹配总数。代码中的 `orderApi.page` 请替换为项目里的查询接口。

::: details 查看实现代码

```vue
<script setup lang="ts">
import { reactive } from "vue";
import { MachTable, selectionColumn, type ColDef } from "@agile-team/mach-table-vue";
import "@agile-team/mach-table-vue/styles.css";
import { useMachTableQuery } from "@agile-team/mach-table-vue/workflows";

interface Order { orderId: string; customer: string; amount: number }

const query = reactive({ keyword: "", status: "" });
const table = useMachTableQuery<Order, typeof query>({
  query,
  rowKey: "orderId",
  pageSize: 20,
  pageSizeOptions: [20, 50, 100, 200],
  debounceMs: 200,
  selectionScope: "preserve",        // 跨页保留选择
  request: async ({ page, pageSize, query, sortModel, filterModel, advancedFilterModel, signal }) => {
    const response = await orderApi.page({
      ...query, page, size: pageSize,
      sort: sortModel, filters: filterModel, expression: advancedFilterModel
    }, { signal });
    return { rows: response.records, total: response.total };
  }
});

const { bindings, error, retry } = table;

const columns: ColDef<Order>[] = [
  selectionColumn(),
  { field: "orderId", headerName: "订单号", pinned: "left" },
  { field: "customer", headerName: "客户", flex: 1 },
  { field: "amount", headerName: "金额", align: "right", filter: "number" }
];
</script>

<template>
  <button v-if="error" type="button" @click="retry()">重新查询</button>
  <div style="height: 360px">
    <MachTable v-bind="bindings" :column-defs="columns" row-selection="multiple">
      <template #empty>暂无订单</template>
    </MachTable>
  </div>
</template>
```

:::

**验证跨页选择。** 在第一页勾一笔订单，到第二页再勾一笔，返回第一页应保留原勾选。`table.selectionState.value.selectedKeys` 在 `mode === "explicit"` 时包含两笔订单的 ID。行键需在所有页唯一。

**全选查询结果。** 改用 `selectionScope: "query"`，调用 `table.selectAllMatching()` 后，`table.selectionState.value` 为 `{ mode: "allMatching", excludedKeys: [...] }`。批量接口要同时接收本次已提交的查询条件、列筛选、快速搜索和选择规则。服务端根据这些条件重建匹配集，再排除用户取消勾选的 ID。此时 `selectedRows` 仅包含当前页的已选记录。

默认自动模式会在翻页、排序或筛选时取数。需要点击查询后才应用表单条件时，参考[分页示例](./getting-started#remote-paging)。`mode: "manual"` 下翻页也需显式调用 `table.reload()`。新请求会取消旧请求，失败时用 `retry()` 重试。

原生 Core 可传入受控的分页状态。

```ts
pagination: { mode: "server", page: 3, pageSize: 20, total: 1280 }
```

## 单元格与整行编辑 {#_2-单元格与整行编辑}

在销售订单里编辑商品明细，在检测矩阵里看范围复制和撤销的效果。[销售订单协同](./getting-started#scene-sales-orders) · [酸洗检测矩阵](./getting-started#scene-production-matrix)

| 进入编辑 | 配置 |
| --- | --- |
| 双击（默认）/ Enter / F2 | 列 `editable: true` |
| 单击 | 全局或列级 `singleClickEdit: true` |
| 编程式 | `api.editing.startCell({ rowIndex: 0, colId: "name" })` |

校验返回字符串即拦截（红框 + 不落库 + 不发事件），支持异步服务端规则：

::: details 查看实现代码

```ts
const columns = [
  {
    field: "score", headerName: "评分", editable: true,
    validate: (value) =>
      typeof value === "number" && value >= 0 && value <= 100 ? true : "请输入 0-100"
  },
  {
    field: "code", headerName: "编码", editable: true,
    validate: async (value) => {
      const available = await businessApi.checkCode(value);
      return available ? true : "编码已存在";
    }
  },
  {
    field: "price", headerName: "单价", editable: true,
    valueSetter: (p) => {
      if (p.newValue < 0) return false;        // 返回 false = 未变更
      p.data.price = p.newValue;
      p.data.total = p.data.qty * p.newValue;  // 联动其他字段
      return true;
    }
  }
];
```

:::

整行编辑（`editType: "fullRow"`）暂存整行草稿、全部校验通过后事务式写入，任意字段失败整行保持编辑；跨字段规则用 `rowEditValidator`（可返回 `{ [colId]: message }` 同时标红多个字段）：

```ts
editType: "fullRow",
rowEditValidator: async ({ values, data }) => {
  if (new Date(String(values.startAt)) > new Date(String(values.endAt))) {
    return { startAt: "开始时间不能晚于结束时间", endAt: "请调整时间范围" };
  }
  return (await permissionApi.canEdit(data.id)) ? true : "当前记录已被锁定";
}
```

## 脏数据、批量保存与版本冲突 {#_3-脏数据、批量保存与版本冲突}

成功写值自动进入变更跟踪，无需业务层另建 diff：

```ts
const result = await api.editing.save(async (changes) => {
  const response = await orderApi.saveBatch(changes);
  return {
    savedRowIds: response.savedIds,   // 部分成功：只确认成功行，失败行保持脏
    failures: response.failures,      // [{ rowId, code, message, colIds, retryable }]
    conflicts: response.conflicts     // [{ rowId, code, serverData, serverVersion }]
  };
});
```

- 保存以稳定快照为边界：请求期间用户继续编辑产生的新改动不会被旧请求误清除；
- 乐观锁冲突必须显式选择：`resolveSaveConflict(api, conflict, "acceptServer" | "keepLocal")`；
- Vue/React 用 `useMachTableEditing(table, { guardBeforeUnload: true })`：模板直接绑定 `edit.dirty/saving/saveError/failedRowIds`，`edit.reveal(rowId, colId)` 定位失败单元格。

## 分组聚合与树形数据 {#_4-分组聚合与树形数据}

任意列声明 `rowGroup: true` 即分组（多列 = 多级），`aggFunc` 列自动聚合：

::: details 查看实现代码

```ts
createGrid(host, {
  columnDefs: [
    { field: "workshop", headerName: "车间", rowGroup: true },   // 一级
    { field: "line", headerName: "产线", rowGroup: true },       // 二级
    { field: "product", headerName: "产品" },
    { field: "output", headerName: "产量", aggFunc: "sum" },
    { field: "rate", headerName: "合格率", aggFunc: "avg" }
  ],
  aggFuncs: { p90: (values) => quantile(values, 0.9) },  // 自定义聚合
  rowData
});
```

:::

树形数据：`treeData: true` + 嵌套 `children` 字段；过滤命中子树自动保留祖先链，排序仅同级兄弟间，勾选父行级联子孙（父复选框三态）。懒加载子节点用可取消的 `loadTreeChildren`：

::: details 查看实现代码

```ts
createGrid(host, {
  treeData: true,
  rowKey: "id",                       // 树形必须提供稳定 id
  isTreeRowExpandable: (p) => p.data.hasChildren,
  loadTreeChildren: async ({ data, signal }) => {
    const rows = await orgApi.children(data.id, { signal });
    return rows;
  },
  columnDefs: [{ field: "name", headerName: "名称" }, { field: "qty", headerName: "数量" }]
});
```

:::

> `treeData` 与 `rowGroup` / `masterDetail` 不支持同时启用；树形 + 无限滚动不支持。

## 主从明细（嵌套子表格） {#_5-主从明细-嵌套子表格}

主表与独立明细表的联动，可在 RobotAdmin 中观察。[远程订单协同](./getting-started#scene-remote-workbench) · [生产计划调度](./getting-started#scene-production-plan)

::: details 查看实现代码

```ts
import { createGrid } from "@agile-team/mach-table";

createGrid(host, {
  masterDetail: true,
  detailRowHeight: 260,
  detailToggleColumn: true,   // 自动插入左侧 ▶ 展开列
  columnDefs: [
    { field: "orderNo", headerName: "订单号", width: 140 },
    { field: "customer", headerName: "客户", flex: 1 }
  ],
  rowData: orders,
  rowKey: "id",
  // 推荐返回 { el, destroy }：明细行被虚拟滚动回收时保证释放嵌套表格
  detailRowRenderer: (params) => {
    const hostEl = document.createElement("div");
    hostEl.style.height = "100%";
    const childApi = createGrid<OrderItem>(hostEl, {
      columnDefs: [
        { field: "sku", headerName: "物料", width: 120 },
        { field: "qty", headerName: "数量", width: 90 }
      ],
      rowData: params.data.items,
      size: "compact"
    });
    return { el: hostEl, destroy: () => childApi.destroy() };
  }
});

// Vue 组件作明细：vueDetailRenderer(OrderDetailPanel)（/adapters 入口）
```

:::

## XLSX 导入导出（可选扩展） {#_6-xlsx-导入导出-可选扩展}

XLSX 不进 Core、不随适配包下载；只有需要 Excel 的页面安装并动态导入：

```bash
pnpm add @agile-team/mach-table-xlsx xlsx
```

::: details 查看实现代码

```ts
import { createXlsxExtension } from "@agile-team/mach-table-xlsx";

const excel = createXlsxExtension(() => import("xlsx"));

await excel.export(api, { fileName: "订单明细.xlsx", sheetName: "订单", onlySelected: false });

const file = input.files?.[0];
if (file) {
  await excel.import(api, await file.arrayBuffer(), {
    sheet: 0,
    mode: "replace",      // replace | append | paste
    headerRowIndex: 0,
    coerceNumbers: true   // 前导零与超安全整数编号保留字符串
  });
}
```

:::

- 导出走 `api.io.exportMatrix({ target: "xlsx" })`，保留 number/boolean/Date 类型，默认公式注入防护；
- 扩展只转换浏览器已加载的数据——服务端分页的全量导出走服务端接口，不要依赖本地桥接；
- 每次矩阵装载上限 10000 数据行 / 100000 单元格；`columns` 可按矩阵顺序指定目标列。

## 列状态与偏好持久化 {#_7-列状态与偏好持久化}

::: details 查看实现代码

```ts
createGrid(host, {
  persistence: {
    key: "tenant:user:orders",     // 含应用/租户/用户/场景，避免身份间共享
    sections: ["columns"],          // 只保存列偏好；也可含 sort/filter/pagination/selection/expansion
    debounceMs: 160
  },
  columnDefs,
  rowData
});

const state = api.state.get();       // 版本化 GridState 快照
api.state.apply(state, { sections: ["columns", "sort"] });
```

:::

未提供 `store` 时使用安全的 localStorage；可接后端或 IndexedDB（实现 `GridStateStore`）。

## 高级过滤与快速搜索 {#_8-高级过滤与快速搜索}

::: details 查看实现代码

```ts
// 跨列快速搜索（工具栏搜索框绑定）
api.filtering.setQuickText("pending");

// 可序列化 AND/OR/NOT 表达式树（可存后端、可恢复）
await api.filtering.setAdvancedModel({
  op: "and",
  children: [
    { field: "status", op: "eq", value: "pending" },
    { field: "amount", op: "gt", value: 10000 }
  ]
});
```

:::

## 更多示例 {#更多食谱}

仓库 [docs/recipes](https://github.com/ChenyCHENYU/MachTable/tree/main/docs/recipes) 另有：范围选择与填充柄、复制粘贴、列工作台、保存视图（saved views）、schema 驱动列、固定行、无限滚动、随机块数据源、可变行高、撤销重做、导入预览、行外观、水印、企业偏好等 30+ 个完整场景。
