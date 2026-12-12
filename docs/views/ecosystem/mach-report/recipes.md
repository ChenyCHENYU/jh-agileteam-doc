---
description: "MachReport 场景示例：生产日报完整宽表、工业标签 ReportLabelStudio 与 defineLabelReport、Excel 模板导入绑定、单元格编辑与数据核对、后端返回 RenderPlan、服务端复用与持久任务…"
pageClass: mach-doc
outline: 2
---

# MachReport 场景示例

按报表形态选择示例。先看每一节的用途和接入点，代码可按需展开。首次接入可先看[最小报表接入示例](./getting-started#demo)。

## 生产日报 · 完整宽表 {#_1-生产日报-完整宽表}

列数很多时用宽表，避免把所有列挤进一张纸：

::: details 查看实现代码

```ts
import { createTableTemplate, defineReport, machReportPlugin } from "@agile-team/mach-report/vue";

const dailyReport = createTableTemplate({
  layout: "wide",
  title: "生产日报",
  columns: [
    { header: "日期", field: "date", widthMm: 32 },
    { header: "班组", field: "team", widthMm: 24 },
    { header: "钢种", field: "grade", widthMm: 36 },
    { header: "产量(t)", field: "output", format: { kind: "number", digits: 3 } },
    { header: "合格率", field: "yieldRate", format: { kind: "percent", digits: 2 } }
    // 继续声明全部业务列，列宽不受 A3/A4 限制
  ]
});

app.use(machReportPlugin, {
  reports: {
    "daily-report": defineReport({
      template: dailyReport,
      load: ({ params, signal }) => productionApi.daily(params, { signal }),
      mapData: (data) => ({ detail: data.rows })
    })
  }
});
```

:::

行为要点：宽表默认 100% 预览、横向滚动；Excel 导出自动把同一逻辑表还原为**一张连续 Sheet**（保留全部列、行与原始值，重复页头只写一次）；宽表 Excel 打印纸型在配置 `xlsx: { paperSize: "a3" }` 中选配，不改变数据列宽。

## 工业标签与材料标识 {#_2-工业标签与材料标识}

从 `/designer` 引入标签工作台，传入材料记录和字段定义。切换两条记录，检查标签上的编号和钢种是否跟随变化。编号字段用文本类型，保留前导零。

::: details 查看实现代码

```vue
<script setup lang="ts">
import { ReportLabelStudio } from "@agile-team/mach-report/designer";
import "@agile-team/mach-report/vue/style.css";

const materials = [
  { id: "0001", grade: "304", weight: 1260 },
  { id: "0002", grade: "316L", weight: 980 },
];
const materialContract = {
  rowKey: "id",
  fields: [
    { field: "id", label: "材料编号", type: "text" as const, semanticRole: "identifier" as const },
    { field: "grade", label: "钢种", type: "text" as const },
    { field: "weight", label: "重量（kg）", type: "number" as const },
  ],
};
</script>

<template>
  <ReportLabelStudio
    :rows="materials"
    :schema="materialContract"
    identity-field="id"
    :brand="{ name: 'MACH STEEL', tagline: '材料追溯' }"
  />
</template>
```

:::

需要按固定版式批量生成标签时，将标签模板和取数接口注册到应用。沿用上面的 `materialContract`，将 `labelTemplate`、`labelApi` 换成项目里的模板和接口。已持有本地记录时可以用 `rows: materials` 替代 `load`。

```ts
import { defineLabelReport, machReportPlugin } from "@agile-team/mach-report/vue";

app.use(machReportPlugin, {
  reports: {
    "material-labels": defineLabelReport({
      template: labelTemplate,                 // 必须是带有效 repeat 的静态固定布局
      load: ({ params, signal }) => labelApi.rows(params, { signal }),
      dataSchema: materialContract             // 单数据集契约，自动按 template.repeat.dataset 映射
    })
  }
});
```

标签的纸张尺寸、版数、二维码与条码配置见[工业标签指南](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/LABELS.md)。

## Excel 模板导入 · 业务报表变模板 {#_3-excel-模板导入-业务报表变模板}

只预览 Excel 时，使用 `importExcelTemplate()` 返回的 `template`。需要把样例行换成接口数据时，再用 `bindExcelTemplate()` 指定表头、明细和字段顺序。下面以「出库明细」工作表为例，A、B、C 列依次为订单号、材料和数量。

::: details 查看实现代码

```ts
import { bindExcelTemplate, importExcelTemplate } from "@agile-team/mach-report/xlsx";

async function createOutboundTemplate(file: File) {
  const sheet = "出库明细";
  const imported = await importExcelTemplate(file, { sheets: [sheet], range: "A1:C4" });
  const bound = bindExcelTemplate(imported, [{
    sheet,
    dataset: "detail",
    header: "A3:C3",
    detail: "A4:C4",
    columns: ["id", "material", "quantity"],
    rowKey: "id",
  }]);
  return bound.template;
}
```

:::

将返回的模板交给 `createLocalFetcher()`，用 `datasets.detail` 传入业务行。实际工作表名、范围和列数要与文件一致。按序号选择第一张工作表时用 `sheets: [1]`。预览组件也可通过 `:excel-import="true"` 打开导入入口，监听 `template-import` 取得结果。[Excel 导入与业务绑定](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/EXCEL_IMPORT.md)

## 单元格编辑与数据核对 {#_4-单元格编辑与数据核对}

出库明细只允许改数量。用 `listOptions.rowKey` 指定稳定的业务主键，再通过 `context.source` 判断数据集与列。双击数量，输入负数应看到校验提示，输入有效数量后可点击「撤销」。示例仅修改本地预览。

::: details 查看实现代码

```vue
<script setup lang="ts">
import {
  ReportPreview, createLocalFetcher, createTableTemplate, useMachReport,
  type ReportEditingOptions,
} from "@agile-team/mach-report/vue";
import "@agile-team/mach-report/vue/style.css";

const report = useMachReport();
const template = createTableTemplate({
  title: "出库明细",
  listOptions: { rowKey: "id" },
  columns: [
    { field: "id", header: "订单号", editable: false },
    { field: "quantity", header: "数量", valueType: "number", editable: true },
  ],
});
const fetcher = createLocalFetcher({
  outbound: { template, datasets: { detail: [{ id: "SO-001", quantity: 12 }] } },
});
const editing: ReportEditingOptions = {
  requireSource: true,
  canEdit: ({ source }) => source?.datasetId === "detail" && source.field === "quantity",
  validate(edit) {
    if (typeof edit.value !== "number" || !Number.isInteger(edit.value) || edit.value < 0) {
      return "数量必须是非负整数";
    }
  },
};
</script>

<template>
  <button type="button" @click="report.undo()">撤销</button>
  <ReportPreview :ref="report.ref" report-id="outbound" :fetcher="fetcher" :editable="editing" height="420px" />
</template>
```

:::

**接入保存接口。** 在 `editing` 中提供 `save(edit, operation)` 可保存单格。支持批量粘贴时，用 `saveBatch(batch, operation)` 一次提交 `batch.requestId` 和 `batch.edits`，由服务端整批校验和保存。将 `operation.signal` 交给请求库，保存失败时抛出错误。撤销和重做也会经过保存逻辑。[编辑与保存契约](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/CELL_EDITING.md)

需要核对多条记录时，可以按任务选择数据工具。

- **安全预填**：`createReportPrefill`——只补空白、稳定业务身份、应用前冲突检查；
- **期间对比**：`compareReportData`——两份快照按键增删变化、精确差额/容差/比率；
- **整批校验**：`validateReportDataset / assertReportValidation`——整批候选检查；
- 状态：`state.dirty`（本次计划有净修改）、`state.saving`、`report.undo() / redo()`、差异审阅定位 `focusField({ tableId?, datasetId?, field })`。

## 后端返回渲染计划（PlanFetcher） {#_5-后端返回渲染计划-planfetcher}

后端已用引擎生成 `RenderPlan`（或异构后端自行排版）时，前端只做展示：

::: details 查看实现代码

```ts
import { machReportPlugin, type PlanFetcher } from "@agile-team/mach-report/vue";

const fetcher: PlanFetcher = async ({ reportIds, params, signal }) => {
  const response = await fetch("/api/report-plan", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reportIds, params }),
    signal
  });
  if (!response.ok) throw new Error(`报表加载失败：HTTP ${response.status}`);
  return response.json();
};

app.use(machReportPlugin, { fetcher });
```

:::

## 服务端复用与持久任务 {#_6-服务端复用与持久任务}

同一套计划与受控输出路径在 Node 侧复用（`/server`、`/server/node`）：

| 能力 | API | 说明 |
|------|-----|------|
| 共用 Runtime | `createReportRuntime` | 预算/队列/逐页生成，浏览器与 Node 同一契约 |
| 持久任务 | `createReportJobService` + `ReportJobStore` | 租约、幂等、取消、失败重试、有界终态归档；多实例原子 CAS 由宿主实现 |
| 文件适配器 | `openFileReportJobStore` | 单进程文件实现；输出摘要 `reportArtifactSha256` |
| 流式 Excel | `writeRowsToXlsx`（`/xlsx/node`） | 大数据量逐行写出，不在内存攒全量 |
| 发布验收 | `reviewReportPublication` | 显式样例的真实 PDF/XLSX 编码验收，不隐式发布 |

Java 后端可按 [OpenAPI 契约 + Java 参考客户端](https://github.com/ChenyCHENYU/MachReport/tree/main/examples/server-java-node) 直连 Node 执行器；真实 HTTP 验证覆盖精度、错误、取消、下载与混合并发。

## 查询参数 · 级联与远程字典 {#_7-查询参数-级联与远程字典}

选择厂别后再加载该厂的产线。模板用 `dependsOn` 声明依赖，页面通过 `:load-param-options="loadParamOptions"` 提供字典加载函数。把下面的 `parameters` 传给模板的 `params` 或预览组件的 `param-defs`，并将 `productionApi.lines` 换成实际接口。

```ts
import type { ReportParamDef, ReportParamOptionsLoader } from "@agile-team/mach-report/vue";

const parameters: ReportParamDef[] = [
  { field: "plant", label: "厂别", type: "select", required: true,
    options: [{ label: "一厂", value: "A" }, { label: "二厂", value: "B" }] },
  { field: "line", label: "产线", type: "select", optionsSource: "lines", dependsOn: ["plant"] },
  { field: "dateRange", label: "日期范围", type: "dateRange" },
  { field: "qty", label: "数量范围", type: "numberRange" },
];

const loadParamOptions: ReportParamOptionsLoader = async ({ source, params, query, limit, signal }) => {
  if (source !== "lines" || !params.plant) return [];
  const lines = await productionApi.lines({ plant: params.plant, query, limit }, { signal });
  return lines.map(line => ({ label: line.name, value: String(line.id) }));
};
```

切换厂别后，已选的产线会清空。若希望在一个控件中逐级选择厂别与产线，用 `type: "cascader"` 和带 `children` 的选项树，查询值为完整叶节点路径的 JSON 字符串。[参数类型与远程字典](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/PARAMETERS.md)

## 更多专题

仓库文档另有：可视化设计器与草稿恢复、复杂报表（主从/树形/动态矩阵）、声明式聚合图表、模板包跨项目搬运、批量生成与打印校准、深层验证与 Office 设备验收等完整专题。
