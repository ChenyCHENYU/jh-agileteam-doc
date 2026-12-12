---
title: 快速上手
description: 按研发阶段查找金恒项目的环境与权限、工程初始化、细部设计、AI 辅助开发、测试和交付资料。
pageClass: guide-page
---

<GuideLanding>

<template #intro>

# 快速上手

按项目类型和当前任务直达对应资料。从确认环境和权限、创建或接手工程，到按设计开发、验证和交付。

</template>

<section class="guide-section" aria-labelledby="project-readiness">

## 开工前准备 {#project-readiness}

先确认各事项的对接人、负责的模块和本轮联调环境，再按清单拿资料。

<div class="guide-grid guide-grid--two">

<section class="guide-card">

### 环境与访问 {.ignore-header}

- [环境信息表](./project-readiness#project-environments)
- [域名信息表](./project-readiness#domains)
- [微服务信息表](./project-readiness#inventory-example)
- [IP 开通验证表](./project-readiness#ip-access-verification)

</section>

<section class="guide-card">

### 项目协作与联调 {.ignore-header}

- [干系人清单](./project-readiness#stakeholders)
- [GitLab 仓库与分支](./project-readiness#gitlab)
- [Jenkins 作业](./project-readiness#jenkins)
- [制品库访问](./project-readiness#package-registries)
- [联调资料与测试权限](./project-readiness#integration)

</section>

</div>

</section>

<section class="guide-section" aria-labelledby="environment">

## 开发环境 {#environment}

按工程类型准备运行时、包管理器和编辑器，验证本机能安装依赖并启动项目或目标服务。

<div class="guide-inline-links">

- [开发环境清单](./environment)
- [前端与移动端](./environment#frontend)
- [Java 环境](./environment#java)
- [VS Code 与扩展](./environment#editor)

</div>

</section>

<section class="guide-section" aria-labelledby="get-started">

<div id="我该从哪里开始"></div>

## 项目创建与接手 {#get-started}

<div class="guide-grid guide-grid--two">

<section class="guide-card guide-entry">

### 新建项目 {.ignore-header}

新建 PC 或移动 H5 业务工程时，用金恒脚手架选模板生成。需要平台基座时找平台同事，Java 后端由项目组技术经理确认。

[查看新建项目指南](./getting-started#new-project){.guide-action}

</section>

<section class="guide-card guide-entry">

### 接手现有工程 {.ignore-header}

确认仓库、分支和联调环境，跑通现有版本并定位业务模块。脚手架按需使用。

[查看工程接手指南](./getting-started#take-over){.guide-action .guide-action--secondary}

</section>

</div>

### 工程结构 {#project-types}

<div class="guide-inline-links">

- [PC 管理端](./project-types#pc)
- [移动端 H5](./project-types#h5)
- [移动端基座](./project-types#mobile-base)
- [Java 后端](./project-types#backend)

</div>

</section>

<section class="guide-section" aria-labelledby="detailed-design">

## 细部设计 {#detailed-design}

按功能核对流程、需求、原型、接口、数据库和代码设计。评审后的资料可以直接用于开发、AI 协作和测试。

<div class="guide-inline-links">

- [设计产物清单](./detailed-design#deliverables)
- [功能设计示例](./detailed-design#example)
- [评审与交接](./detailed-design#review)

</div>

</section>

<section class="guide-section" aria-labelledby="daily-tasks">

<div id="🎯-任务直达"></div>

## 开发与 UI 规范 {#daily-tasks}

按端型确认工程约束和接口契约。有界面的改动同步核对组件、交互状态和适配要求，所需依赖按场景选用。

<div class="guide-inline-links">

- [代码与接口](./development-tasks)
- [UI 与交互](./development-tasks#ui)
- [组件与依赖选用](./development-tasks#reuse)

</div>

</section>

<section class="guide-section" aria-labelledby="ai-collaboration">

<div id="📦-五包工程能力"></div>

## AI 辅助开发 {#ai-collaboration}

做 PC 页面、写 Java 接口，或给改动补一轮回归，都可以用团队现成的工程包。

<div class="guide-grid guide-grid--three">

<section class="guide-card">

### 写页面和接口 {.ignore-header}

Kit 做 PC 页面和工程校验，UI 对齐组件样式和交互，BD 按契约开发 Java 服务。

- [wl-skills-kit](/frontend/pc/skills/)
- [wl-skills-ui](/views/styling/wl-skills-ui)
- [wl-skills-bd](/backend/skills/)

</section>

<section class="guide-card">

### 补用例和跑回归 {.ignore-header}

从需求或接口契约补用例，跑冒烟和回归，把结果整理进测试报告。

- [wl-skills-test](/views/testing/usage-guide)

</section>

<section class="guide-card">

### 合并与发布 {.ignore-header}

把检查、评审和流水线结果对到本次提交，按项目策略走门禁。

- [wl-skills-gate](/views/ecosystem/gate)

</section>

</div>

<div class="guide-inline-links">

- [怎么给 AI 交代任务](./ai-collaboration#project-context)
- [按手上的任务选包](./ai-collaboration#engineering-tools)
- [改完怎么验](./ai-collaboration#verification)

</div>

</section>

<section class="guide-section" aria-labelledby="testing">

## 测试与质量验证 {#testing}

根据验收条件和改动范围选择冒烟、接口、端到端或回归验证，把结果和待跟进问题交给评审与门禁。

<div class="guide-inline-links">

- [确定测试范围](./testing#scope)
- [整理提测资料](./testing#handoff)

</div>

</section>

<section class="guide-section" aria-labelledby="delivery">

## Gate 与交付 {#delivery}

把各阶段形成的质量证据关联到本次候选提交。按项目策略完成正式评审、门禁和发布后验证。

<div class="guide-inline-links">

- [九维质量要求](./delivery#quality-dimensions)
- [提交、检查与评审](./delivery#review)
- [交付验收标准](./delivery#release)

</div>

</section>

<section class="guide-section" aria-labelledby="guide-feedback">

## 反馈与共建 {#guide-feedback}

发现错误或缺少示例时，请附上页面链接、预期效果和复现步骤。提交修订前，按[本站贡献指南](https://github.com/ChenyCHENYU/jh-agileteam-doc/blob/main/CONTRIBUTING.md)检查链接和构建结果。示例和截图请先去掉真实项目名、地址和凭据。

<AuthorTag :authors="['ZhuXiang','YangTianGuang','CHENY','ZhongYu']" />

</section>

</GuideLanding>
