---
description: MachReport 预览组件的可操作示例、Props 默认值、事件、实例方法、插槽，以及本地模板和远程数据的接入方式。
pageClass: mach-doc
outline: 2
---

# MachReport API 参考

Vue 页面通过 `ReportPreview` 显示报表，用 `useMachReport()` 控制重新加载、翻页和导出。调用方提供报表 ID、查询参数和数据源。已有全局插件的应用可以直接使用注册的 `MachReportPreview`。

## 接入速查 {#basic-usage}

先用[最小报表接入示例](./getting-started#demo)放入预览组件，再按场景加入查询、重载或导出操作。

| 场景 | 配置或调用 |
| --- | --- |
| 显示报表 | 传入 `report-id` 和 `fetcher`，按需传 `params` |
| 用户提交查询 | `report.setParams(values)`，也可以更新 `params` 触发自动查询 |
| 读取加载结果 | `@loaded` 提供页数，`@error` 提供文案与错误详情 |
| 由页面控制预览 | `:ref="report.ref"`，调用 `report.reload()` 或 `report.exportAs('xlsx')` |

## 数据源怎么接 {#data-source}

| 业务场景 | 数据来源 | 页面如何使用 |
| --- | --- | --- |
| 固定模板和样例数据 | `createLocalFetcher({ id: { template, datasets } })` | 传给组件的 `fetcher`。 |
| 前端定义模板，接口返回业务记录 | `defineReport({ template, load, mapData })` | `load({ reportId, params, signal })` 调接口。需要时用 `mapData` 转为 `{ detail: rows }`，通过插件的 `reports` 集中注册或交给 `createLocalFetcher`。 |
| 后端直接返回分页计划 | `PlanFetcher` → `Promise<RenderPlan>` | 在 `fetcher` 中用 `reportIds`、`params` 和 `signal` 调后端。 |

优先使用组件传入的 `fetcher`，其次是插件的 `fetcher`，然后是插件的 `reports`。接后端计划时，可按下面的方式替换基本示例里的 `fetcher`。将示例路径换成项目提供的接口。

::: details 查看后端返回 RenderPlan 的代码

```ts
import { validateRenderPlan, type PlanFetcher, type RenderPlan } from '@agile-team/mach-report/vue'

const fetcher: PlanFetcher = async ({ reportIds, params, signal }) => {
  const response = await fetch('/api/reports/plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportIds, params }),
    signal,
  })
  if (!response.ok) throw new Error('报表加载失败')
  const plan: unknown = await response.json()
  const validation = validateRenderPlan(plan)
  if (!validation.ok) throw new Error(validation.errors[0]?.message ?? '报表计划无效')
  return plan as RenderPlan
}
```

:::

`RenderPlan` 描述输出页及其中的组件，页面和元素尺寸使用毫米。若需由页面按钮发起查询，设置 `:auto-load="false"`，再调用 `await report.setParams({ status: '已发货' })`。该方法默认会查询，传第二个参数 `{ reload: false }` 可仅更新参数。

## 组件属性 {#props}

下列默认值以组件未收到预设和全局覆盖为前提。组件显式传值优先于选中的预设和应用默认值。

### 数据与查询

| 属性 | 类型 | 默认与行为 |
| --- | --- | --- |
| `report-id` | `string \| string[] \| null` | `null`。可传单 ID、逗号分隔字符串或数组，多 ID 按顺序拼接报表页。 |
| `params` | `Record<string, string>` | `{}`。查询参数，以字符串传入。 |
| `fetcher` | `PlanFetcher \| null` | `null`。传入后优先使用该数据源。 |
| `auto-load` | `boolean` | `true`。挂载以及 ID、参数或数据源变化时查询。手动模式用 `reload()`。 |
| `param-defs` | `ReportParamDef[]` | 未传时从数据源取模板参数。传 `[]` 清除参数定义。 |
| `load-param-options` | `ReportParamOptionsLoader` | 未设置。为查询面板中配置了 `optionsSource` 的字段加载选项。 |
| `show-params` | `boolean` | `true`。有参数定义时显示面板，关闭后仍可传 `params`。 |
| `refresh` | `ReportRefreshOptions` | 未设置。可提供刷新标识和保留上一份快照的策略。 |

### 预览与交互

| 属性 | 类型 | 默认与行为 |
| --- | --- | --- |
| `height` | `string` | `'100vh'`。嵌入页面时可传 `'440px'`、`'70vh'` 等 CSS 高度。 |
| `gap-px` | `number` | `18`。预览时的页间距。 |
| `show-export` / `show-print` / `show-pdf-window` / `show-settings` | `boolean` | 均为 `true`。控制工具栏入口的显示。 |
| `toolbar` / `interaction` | `MachReportToolbarOptions` / `ReportInteractionOptions` | `{}` / `{}`。控制搜索、缩略图、缩放、导出格式和交互能力。 |
| `editable` | `boolean \| ReportEditingOptions` | `false`。`true` 启用本地编辑。对象可指定权限、校验和业务保存。 |
| `excel-import` | `boolean \| ExcelImportOptions` | `false`。打开内置 Excel 模板导入入口，或传导入选项。 |
| `empty-state` | `boolean \| ReportEmptyState` | `false`。配置零行业务结果的预览提示。 |
| `guard-changes` / `before-discard` | `boolean` / `ReportBeforeDiscard` | `true` / 未设置。控制丢弃未保存编辑前的确认。 |
| `preferences` / `drill` | `ReportPreferencesOptions` / `ReportDrillOptions` | 未设置。提供预览偏好与宿主下钻入口。 |
| `prefill` / `data-comparison` | 对应的核对选项对象或 `false` | 未设置。配置预填复核和业务数据对比。 |
| `preset` / `messages` | `string` / `Partial<MachReportMessages>` | 使用应用配置的默认预设和内置文案，可按页面覆盖。 |
| `output` / `print-options` / `assets` / `export-execution` | 对应的输出、打印、资源和导出执行选项 | 按需覆盖应用配置，分别控制输出策略、打印参数、资源解析和导出调度。 |
| `debug` | `boolean` | `false`。启用调试面板。 |

## 事件 {#events}

| 事件 | 触发时机 | 回调参数 |
| --- | --- | --- |
| `loaded` | 预览计划加载完成 | `(pageCount: number)` |
| `error` | 查询、渲染、导出或其他操作遇到错误 | `(message: string, detail?: { code: string; cause?: unknown })` |
| `warning` | 查询或输出等操作产生警告 | `(message: string)` |
| `task` / `diagnostic` | 任务状态或诊断产生变化 | `(task: Readonly<ReportPreviewTask>)` / `(diagnostic: Readonly<ReportPreviewDiagnostic>)` |
| `cell-edit` | 单元格编辑产生变更记录 | `(edit: ReportCellEdit)` |
| `template-import` | Excel 模板导入完成 | `(result: ExcelImportResult)` |
| `preferences-change` | 预览偏好变化 | `(preferences: Readonly<ReportPreviewPreferences>)` |
| `search-change` / `locate-complete` | 搜索状态变化、定位结束 | `(snapshot: ReportSearchSnapshot)` / `(event: ReportLocateEvent)` |

`error` 可读取 `detail?.code` 区分 `param`、`fetch`、`validate`、`render`、`pdf`、`print`、`export`、`edit`、`import` 和 `config`。处理函数可只接收第一项文案。

## 实例方法 {#methods}

父页面优先使用 `const report = useMachReport()`，再用 `:ref="report.ref"` 绑定。表中的返回类型按此控制句柄列出。组件的模板 ref 也暴露这些控制方法。`ready.value` 表示组件已绑定，具体能否输出由只读 `state.canExport` 与 `state.canPrint` 表示。

| 方法 | 返回值 | 用途 |
| --- | --- | --- |
| `reload()` / `setParams(values, options?)` | `Promise<void>` | 重新加载，或合并参数后加载。`options.reload: false` 只更新参数。 |
| `gotoPage(page)` | `void` | 跳到指定页，页码从 `1` 开始。 |
| `exportAs(format)` | `Promise<void>` | 导出 `html`、`pdf`、`xlsx`、`png` 或 `word`。兼容别名为 `excel`、`image`、`doc`。 |
| `print()` / `openPdfWindow()` | `Promise<void>` / `void` | 打印或打开 PDF 窗口。打开窗口时直接在点击处理函数中调用。 |
| `checkPdfFont()` / `getPlan()` | `Promise<PdfFontCheckResult>` / `RenderPlan \| null` | 预检 PDF 字体，或读取当前计划副本。 |
| `getChanges()` / `getDifferences()` | `ReportCellEdit[]` | 读取待处理编辑和差异。 |
| `undo()` / `redo()` / `restoreChanges()` | `Promise<boolean>` | 撤销、重做或恢复编辑。 |
| `getSelection()` / `getSearchState()` | `ReportCellSelection \| null` / `ReportSearchSnapshot` | 读取选区或搜索状态。 |
| `focusCell(address, extend?)` / `focusField(target)` | `Promise<boolean>` | 定位到渲染单元格或业务字段。 |
| `copySelection()` / `pasteSelection(text)` | `string` / `Promise<boolean>` | 读取选区文本或粘贴到可编辑选区。 |
| `importExcel(input, options?)` | `Promise<ExcelImportResult \| null>` | 传 `ArrayBuffer`、`Uint8Array` 或 `Blob` 导入工作簿。 |
| `cancelTask()` / `confirmDiscard(reason?)` | `void` / `Promise<boolean>` | 取消当前任务或请求丢弃确认。 |
| `getOutputDiagnostics(format)` | 只读诊断数组 | 读取对应输出格式的诊断记录。 |

## 插槽 {#slots}

| 插槽 | 作用域参数 | 用途 |
| --- | --- | --- |
| `export` | `{ busy, exportReport, formats, messages }` | 自定义导出工具栏入口，使用组件提供的格式和导出函数。 |
| `pagination` | `{ pageCount, currentPage, gotoPage }` | 自定义底部分页。 |
| `settings` | 无 | 在设置面板添加宿主配置。 |
| `default` | 无 | 在预览浮层放置自定义按钮或状态提示。 |

自定义页数提示时，把下面的模板加到 `ReportPreview` 内。例如在只有一页时保留页数提示，多页时提供返回首页。

```vue
<template #pagination="{ currentPage, pageCount, gotoPage }">
  <span>第 {{ currentPage }} / {{ pageCount }} 页</span>
  <button v-if="currentPage > 1" type="button" @click="gotoPage(1)">回到首页</button>
</template>
```

## 模板与输出 {#templates-and-output}

| 想完成的工作 | 用什么 |
| --- | --- |
| 排版标准纸张 | `createTableTemplate({ title, columns, paper, landscape })`。默认 A4，四边各 `10mm`。 |
| 预览完整宽表 | `createTableTemplate({ layout: 'wide', columns })`。自然列宽模式按列展开，不配置 `paper`。 |
| 生成分页计划 | 核心入口的 `paginateTemplate(template, datasets)`、`validateRenderPlan(plan)`。 |
| 编辑与管理模板 | 核心入口的 `defineReportTemplate`、`createTemplateRegistry`。Excel 解析与绑定从 `/xlsx` 引入。 |
| 在组件外导出 | `/pdf` 的 `renderPlanToPdf`、`/xlsx` 的 `renderPlanToXlsx`，或 `/server` 的报表运行时。 |

更多模板、标签、渲染计划和后端用法见[场景示例](./recipes) · [引擎 API](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/API.md) · [单元格编辑](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/CELL_EDITING.md) · [服务端](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/SERVER.md)。
