---
description: 用 MachReport 在 Vue 项目接入报表模板、业务数据、预览和文件导出，并查阅完整工作台源码。
pageClass: mach-doc
outline: 2
---

# MachReport 安装与接入

<p class="mach-lead">从模板、明细数据和预览组件开始，生成一份可查询、可导出的报表。</p>

## 接入 Vue 项目 {#install}

安装 MachReport。页面从 `@agile-team/mach-report/vue` 导入组件，并引入 `@agile-team/mach-report/vue/style.css`。

```bash
pnpm add @agile-team/mach-report
```

1. **定模板。** 用 `createTableTemplate()` 声明标题和列。每列的 `field` 对应数据字段，默认明细集名是 `detail`。
2. **接数据。** 用 `createLocalFetcher()` 将模板和取数逻辑注册到报表 ID，例如 `outbound`。
3. **放进页面。** 给 `ReportPreview` 传相同的 `report-id`、`fetcher` 和预览高度。按需要传 `params`，或通过 `useMachReport()` 添加业务按钮。

## 最小接入示例 {#demo}

以下代码生成一份出库明细，可以直接放进 Vue 页面。需要业务查询时，按下一节替换数据源。

::: details 最小 Vue 接入代码

```vue
<script setup lang="ts">
import { ReportPreview, createLocalFetcher, createTableTemplate } from '@agile-team/mach-report/vue'
import '@agile-team/mach-report/vue/style.css'

const template = createTableTemplate({
  title: '出库明细',
  columns: [
    { field: 'id', header: '订单号' },
    { field: 'quantity', header: '数量' },
  ],
})
const fetcher = createLocalFetcher({
  outbound: { template, datasets: { detail: [{ id: 'SO-001', quantity: 12 }] } },
})
</script>

<template>
  <ReportPreview report-id="outbound" :fetcher="fetcher" height="420px" />
</template>
```

:::

## 业务数据放在哪里 {#data-source}

| 你已有的东西 | 接入位置 |
| --- | --- |
| 本地数组和模板 | `createLocalFetcher({ id: { template, datasets } })` |
| 接口返回原始明细 | `defineReport({ template, load, mapData })`。通过 `load` 请求，按模板的数据集名称转换响应。 |
| 后端生成分页计划 | 传入返回 `RenderPlan` 的 `PlanFetcher`。 |
| 多个页面复用数份报表 | 用插件的 `reports` 统一注册，业务页面使用 `report-id` 获取对应模板。 |

接口如何传取消信号、组件如何处理事件、页内按钮如何调用见[数据源与组件 API](./api#data-source)。

## 继续接入 {#next}

| 需求 | 去哪里 |
| --- | --- |
| 自然宽度预览多列、导入 Excel 模板或做业务填报 | [报表场景示例](./recipes) |
| 查预览属性、事件及导出方法 | [预览组件 API](./api) |
| 查模板版本、报表实例、预览与出件如何配合 | [MachReport 完整工作台源码](https://github.com/ChenyCHENYU/MachReport/tree/main/examples/minimal) |
| 后端复用模板、生成文件和调度任务 | [MachReport 服务端](https://github.com/ChenyCHENYU/MachReport/blob/main/docs/SERVER.md) |
