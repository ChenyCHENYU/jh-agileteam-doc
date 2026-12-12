---
description: 按场景体验 RobotAdmin 中的 MachTable，查看每个页面的操作效果、组件 API 和源码。
pageClass: mach-doc
outline: 2
---

<script setup>
import MachTableScenarios from '../../../.vitepress/components/MachTableScenarios.vue'
</script>

# MachTable 演示与接入

<p class="mach-lead">从你要实现的交互出发，打开 RobotAdmin 的对应页面，再查它实际用了哪些 MachTable API。</p>

## RobotAdmin 实战预览 {#demo}

选一个场景，下方显示操作提示、对应 API 和页面源码。预览使用 RobotAdmin 的公开演示数据。

<MachTableScenarios />

## 接入 Vue 项目 {#install}

安装 Vue 适配包，然后在应用入口或页面引入 `@agile-team/mach-table-vue/styles.css`。

```bash
pnpm add @agile-team/mach-table-vue
```

1. **定义列。** `field` 与行数据字段对应，`headerName` 是表头文字。需要状态徽标等自定义内容时，可用 `#cell-列ID`。
2. **传行数据。** `row-data` 传数组，`row-key` 指定稳定且唯一的字段，例如订单 ID。
3. **给表格一个高度。** 在组件外层设置高度，滚动和列宽由网格负责。

::: details 最小 Vue 接入代码

```vue
<script setup lang="ts">
import { MachTable, defineVueColumns } from '@agile-team/mach-table-vue'
import '@agile-team/mach-table-vue/styles.css'

const rows = [{ id: 'SO-001', quantity: 12 }]
const columns = defineVueColumns<(typeof rows)[number]>([
  { field: 'id', headerName: '订单号' },
  { field: 'quantity', headerName: '数量' },
])
</script>

<template>
  <div style="height: 280px">
    <MachTable :column-defs="columns" :row-data="rows" row-key="id" />
  </div>
</template>
```

:::

已接入的项目可以直接查[组件属性与实例方法](./api)。

## 服务端分页 {#remote-paging}

接口返回当前页的 `rows` 和命中总数 `total`。将 `useMachTableQuery()` 的 `bindings` 传给表格，默认自动加载首屏和后续分页。输入框保存草稿，点击「查询」才更新查询条件并回到第一页。

::: details 查看可复制的分页示例

示例用 24 条订单模拟分页接口。翻到第 2 页应显示 `SO-006` 至 `SO-010`。输入 `SO-02`，点击「查询」后应从 `SO-020` 开始，共 5 条。接入业务接口时，把 `signal` 传给请求库，并将响应转换为 `{ rows, total }`。

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { MachTable, defineVueColumns } from '@agile-team/mach-table-vue'
import { useMachTableQuery } from '@agile-team/mach-table-vue/workflows'
import '@agile-team/mach-table-vue/styles.css'

const orders = Array.from({ length: 24 }, (_, i) => ({
  id: 'SO-' + String(i + 1).padStart(3, '0'),
}))
type Order = (typeof orders)[number]

const keyword = ref('')
const appliedKeyword = ref('')
const columns = defineVueColumns<Order>([
  { field: 'id', headerName: '订单号', flex: 1, sortable: false, filter: false },
])
const { bindings, error, reload, retry } = useMachTableQuery<Order, { keyword: string }>({
  query: () => ({ keyword: appliedKeyword.value }),
  rowKey: 'id',
  pageSize: 5,
  pageSizeOptions: [5, 10, 20],
  async request({ page, pageSize, query, signal }) {
    signal.throwIfAborted()
    const matches = orders.filter(row => row.id.includes(query.keyword))
    const offset = (page - 1) * pageSize
    return { rows: matches.slice(offset, offset + pageSize), total: matches.length }
  },
})

function search() {
  const next = keyword.value.trim()
  if (next === appliedKeyword.value) return reload({ resetPage: true })
  appliedKeyword.value = next
}
</script>

<template>
  <form @submit.prevent="search">
    <label>订单号 <input v-model="keyword" type="search" /></label>
    <button type="submit">查询</button>
    <button v-if="error" type="button" @click="retry()">重试</button>
  </form>
  <div style="height: 320px">
    <MachTable v-bind="bindings" :column-defs="columns" />
  </div>
</template>
```

:::

## 继续接入 {#next}

| 需求 | 去哪里 |
| --- | --- |
| 跨页勾选、批量编辑和导出 | [表格场景示例](./recipes) |
| 全局注册、命名预设和异步加载 | [Vue 接入指南](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/guide/vue.md) |
| React 或无框架项目 | [适配入口与类型](https://github.com/ChenyCHENYU/MachTable/blob/main/docs/api/exports.md) |
