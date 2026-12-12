---
description: 按场景体验 RobotAdmin 中的 MachTable，查找组件 API 和分页、编辑与导出示例。
pageClass: mach-doc
outline: 2
---

# MachTable 数据表格

<p class="mach-lead">用于宽表、大列表和需要在表格内编辑的工作台。页面提供列定义和行数据，表格负责渲染、选择、排序和编辑交互。</p>

<div class="mach-links">
  <a href="./getting-started#demo"><strong>按场景体验 RobotAdmin →</strong><span>打开真实页面，看远程分页、勾选联动、拖拽和编辑分别怎么实现。</span></a>
  <a href="./api"><strong>查询组件 API →</strong><span>查列配置、Props 默认值、事件参数和实例调用方式。</span></a>
  <a href="./recipes"><strong>按业务场景接入 →</strong><span>服务端分页、跨页选择、行编辑、树形列表和数据导出。</span></a>
</div>

## 哪些场景适合用

| 需求 | 从哪里开始 |
| --- | --- |
| 中后台常规查询、分页和平台通用组件 | [平台 BaseTable](/frontend/pc/components/base-table) |
| 列多、行多，需要固定列或虚拟滚动 | [首个 MachTable 页面](./getting-started) |
| 服务端分页，选择跨多页记录 | [远程分页和跨页选择](./recipes#_1-服务端分页、排序与跨页选择) |
| 在表格中编辑、校验并批量保存 | [单元格和整行编辑](./recipes#_2-单元格与整行编辑) |
| 需要树形数据、分组或嵌套明细 | [场景示例](./recipes) |

## 选用哪个包

| 使用环境 | 包 |
| --- | --- |
| Vue 3 | `@agile-team/mach-table-vue` |
| React 18+ | `@agile-team/mach-table-react` |
| 原生 TypeScript / JavaScript | `@agile-team/mach-table` |
| XLSX 导入导出 | 按需安装 `@agile-team/mach-table-xlsx` |

选一个与项目技术栈匹配的入口，适配包会带入对应 Core。安装与配置见[演示与接入](./getting-started#install)。

## 项目信息

Core <NpmVersion pkg="@agile-team/mach-table" fallback="0.38.0" />。查看[源码与完整指南](https://github.com/ChenyCHENYU/MachTable/tree/main/docs)及[授权说明](https://github.com/ChenyCHENYU/MachTable/blob/main/LICENSING.md)。

采用 Source-Available License 1.0，安装、集成与分发等用途须遵守作者授权条款。

<AuthorTag :authors="['CHENY']" />
