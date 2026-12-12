---
description: "以订单状态筛选为例，从需求与接口约定到前后端协作、测试和交付，按任务选择工程能力。"
---

# AI 工作流

<AuthorTag :authors="['ZhuXiang','CHENY','YangTianGuang']" />

接到需求后，先找手上的材料和当前卡点。[准备任务上下文](/views/guide/ai-collaboration#project-context) · [按场景选工程包](/views/guide/ai-collaboration#engineering-tools)

## 全链路总览

以[订单状态筛选](/views/guide/detailed-design#example)为例，各阶段沿用同一份验收条件。

| 当前要解决的问题 | 给 AI 的材料 | 交付前要核对什么 |
| --- | --- | --- |
| 筛选规则还没定 | 角色、状态字典、列表原型 | 查询时回到第 1 页，翻页保留条件，重置后取全部可见状态。 |
| 前后端怎么对接 | 页面字段、接口契约、已有查询实现 | 「待发货」传 `PENDING`，重置省略 `status`。权限过滤同时作用于结果和总数。 |
| 怎么确认改对了 | 跨页数据、权限不同的账号、空结果和失败响应 | 按[示例用例](/views/guide/testing#execution)核对两页记录、重置结果和重试行为。 |
| 能否交付 | 本轮候选提交、原始报告和审查意见 | 核对必需检查、独立评审和发布所用制品。 |

## 阶段导航

| 阶段 | 用到的能力 | 进入专题 |
| --- | --- | --- |
| 设计 | Design 梳理流程、原型、数据库与接口 | [详设输入](./detail-design) · [设计 Skills](./design-skills) · [原型标注](./prototype) |
| 开发 | Kit 与 BD 对齐前后端契约，UI 核对 PC 页面交互 | [契约驱动协作](./fullstack-dev) · [界面规范](/views/styling/wl-skills-ui) |
| 测试 | Test 从契约补用例，执行并整理验证记录 | [测试工作流](./testing) · [测试快速上手](/views/testing/quick-start) |
| 交付 | Gate 核对候选、扫描、评审与流水线证据 | [交付条件](/views/guide/delivery#release) · [工程接入](/views/ecosystem/gate) |

## 状态一览

项目实际接入情况决定本次能用哪些能力。先在目标仓库核对依赖和宿主入口，再用同一任务的 `runId` 查执行结果。查看包版本与使用条件可进入[工程生态](/views/ecosystem/)。

| 看到的记录 | 能确认什么 |
| --- | --- |
| 依赖清单、宿主入口诊断 | 本项目安装了哪些包，编辑器可从哪里发现它们。 |
| 任务判定与计划 | 这次任务适用哪些规则，哪些检查还要执行。 |
| 执行记录与原始报告 | 实际检查了哪些文件或用例，哪些失败、跳过或未验证。 |

## 与其他板块的分工

- 查项目准备和开发步骤，进入[快速上手](/views/guide/)。
- 查代码生成、校验命令和交付约定，进入[前端 Skill 流水线](/frontend/pc/skills/skill-pipeline)或[后端契约流水线](/backend/skills/skill-pipeline)。
- 了解工具分层、人员能力和团队推广，进入[AI 最佳实践](/views/best-practices/)、[成熟度对照](/views/best-practices/maturity)或[宣贯方案](/views/rollout/)。
