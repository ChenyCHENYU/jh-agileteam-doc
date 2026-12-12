---
title: 开发与 UI 规范
description: 开发前按端型选择编码、接口、UI、Git 和工程依赖约定。
pageClass: guide-page
---

# 开发与 UI 规范

先以项目仓库中的规则、已接入的工具和项目组确认的设计基线为准。开始改动前，明确要修改的模块、接口和验收条件。

## 明确需求和验收条件 {#requirements}

先按[细部设计与评审](./detailed-design)确认本次功能对应的业务规则、角色权限和验收场景。进入实现时，用已确认的原型、契约或数据设计核对改动范围。

## 选择编码与工程约定 {#coding}

| 工程类型 | 开发前先对齐 |
| --- | --- |
| PC 管理端 | 模块与路由边界、项目已有的表格和表单组件、接口与状态管理。[PC 开发规范](/frontend/pc/standards) |
| 移动端 H5 | 路由与接口、设计令牌、Mock 和目标端适配。[移动 H5 开发规范](/frontend/mobile-h5/standards) |
| 移动端基座 | 子应用入口、登录上下文和宿主能力，按目标平台验证。[移动基座集成](/frontend/mobile-uniapp/integration) |
| Java 后端 | 服务分层、接口契约、配置和数据变更边界。[后端工程规范](/backend/standards) |

开工时确认目标分支、提交格式、评审要求以及项目启用的检查。提交前按项目脚本验证改动范围。采用 V3 的项目按[提交、检查与评审](./delivery#review)核对分支和合并要求。启用了 `@robot-admin/git-standards` 的前端项目另查[提交工具与 Hooks](/frontend/quick-start/08-git)，Java 工程见[后端提交与协作](/backend/quick-start#五、提交与协作)。

## 对齐接口与联调 {#api}

在实现前对齐请求与响应、权限、错误码和异常行为。接口变更同步影响的页面、Mock 和验证用例。有外部调用方时，先确认兼容方案和联调环境。

- [PC 接口契约](/frontend/pc/skills/api-contract)
- [移动 H5 接口约定](/frontend/mobile-h5/api-spec)
- [前后端契约协作](/views/ai-workflow/fullstack-dev)

## 核对 UI 与交互 {#ui}

以项目确认的 UI 规范、设计令牌和现有组件为准。开发有界面的功能时，按改动核对页面布局、表单反馈、加载与空态、错误与权限提示，以及目标设备或宿主上的交互。

- [适用 PC 项目的 UI 接入和验收](/views/rollout/ui)
- [移动 H5 样式与适配规范](/frontend/mobile-h5/standards#样式规范)

## 按需选用组件与依赖 {#reuse}

先查项目已使用的组件与版本。确实需要新增依赖时，按端型和用途查工程生态，核对适用范围、接入方式和版本兼容性，并按仓库约定更新锁文件。

- 查 [PC 组件目录](/ui-components/)，或进入[工程生态](/views/ecosystem/)选用表格、报表、校验和工具包。
- 查平台权限和公共服务，进入[平台手册](/platform/)。
- 查 AI 工程包的适用范围和使用方式，进入[AI 辅助开发](./ai-collaboration#engineering-tools)。

## 开发后的检查 {#testing}

按仓库约定完成基础检查。涉及业务行为时进入[测试与质量验证](./testing)，根据改动范围整理用例和验证结果。

<div id="delivery"></div>

需要提交评审或发布时，查阅 [Gate 与交付](./delivery)。

## 排查开发阻塞 {#troubleshooting}

先用当前分支和联调环境复现问题，辨别是依赖、权限、构建还是宿主配置，再查[疑难杂症](/views/troubleshooting/)。
