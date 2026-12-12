---
description: 选择 MachReport 的报表场景，查看 Vue 接入、组件 API 和模板、宽表及填报示例。
pageClass: mach-doc
outline: 2
---

# MachReport 报表引擎

<p class="mach-lead">把业务数据排成可预览、打印和导出的报表。应用提供模板、数据与查询条件，MachReport 负责分页和输出。</p>

<div class="mach-links">
  <a href="./getting-started"><strong>接入首份报表 →</strong><span>用模板、明细和报表 ID 配置 Vue 预览组件。</span></a>
  <a href="./api"><strong>查询组件 API →</strong><span>查报表 ID、数据源、加载事件、预览方法和插槽。</span></a>
  <a href="./recipes"><strong>按业务场景接入 →</strong><span>宽表、工业标签、Excel 模板、填报和后端生成报表。</span></a>
</div>

## 先选报表形态

| 需求 | 从哪里开始 |
| --- | --- |
| 出库单、明细报表，按纸张预览或打印 | [从模板和明细数据开始](./getting-started) |
| 列数很多，预览时需要横向滚动 | [完整宽表](./recipes#_1-生产日报-完整宽表) |
| 每条记录生成一份工业标签 | [工业标签](./recipes#_2-工业标签与材料标识) |
| 复用业务部门维护的 Excel 样式 | [导入 Excel 模板](./recipes#_3-excel-模板导入-业务报表变模板) |
| 公司平台已有低代码报表模板 | [平台报表接入指南](/platform/report-guide) |

## 接入时准备什么

| 手里已有 | 需要配置 |
| --- | --- |
| 报表列和示例数据 | 模板定义、明细数据集、报表 ID |
| 可查询业务接口 | 报表 ID、查询参数、接口结果到数据集的映射 |
| 服务端生成的分页计划 | 返回 `RenderPlan` 的数据源 |
| 预览外的打印或文件导出按钮 | `useMachReport()` 控制句柄及所需输出配置 |

Vue 页面使用 `@agile-team/mach-report/vue`。输出库和服务端能力用各自的子入口。对应配置见[组件 API](./api)。

## 项目信息

<NpmVersion pkg="@agile-team/mach-report" fallback="2.21.1" />。查看[源码与完整指南](https://github.com/ChenyCHENYU/MachReport/tree/main/docs)及[授权说明](https://github.com/ChenyCHENYU/MachReport/blob/main/LICENSING.md)。

采用 Source-Available License 1.0，安装、集成与分发等用途须遵守作者授权条款。

<AuthorTag :authors="['CHENY']" />
