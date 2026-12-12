---
description: "前端快速上手导航：工程体系入门总览，面向新人、转全栈与了解 AI 工程实践的同学。"
---

# 前端快速上手

<AuthorTag :authors="['ZhuXiang','CHENY','ZhongYu','XuQingYu','MaJiaRui']" />

前端团队工程体系的入门导航。无论你是刚了解的小伙伴、转全栈的后端，还是想了解前端 AI 工程化实践的同学，从这里开始。

## 快速上手三步走

**先选工程入口。** 新建项目用[金恒脚手架](/scaffold/create)选 PC 或 H5。接手已有项目从[安装与启动](./getting-started)开始，按目标分支复核版本。

**再核对开发环境。** 新模板推荐 Node.js 24，包管理器为 `pnpm@11.8.0`。个人编辑器已有配置时先运行 `vscode-config install --dry-run`，确认差异后按需合并。[编辑器配置](./installation)

**按端型选择开发资料。**

| 工程 | 开发入口 | 首次验证 |
| --- | --- | --- |
| PC 业务子系统 | [架构](../pc/architecture) · [已接入的 PC Kit](../pc/skills/) | 进入业务菜单，确认公共模块加载和接口环境。 |
| 移动 H5 | [运行预设](../mobile-h5/#环境配置) · [项目内置 Skill](../mobile-h5/usage-guide) | 在目标预设验证路由、权限和返回行为。 |
| uniApp 基座 | [接入说明](../mobile-uniapp/) · [子应用接入](../mobile-uniapp/quick-access) | 从平台团队提供的基座打开目标子应用。 |

## 本章节导航

| 页面 | 说明 |
|------|------|
| [快速开始](./getting-started) | Node / pnpm 环境检查、工程入口、启动开发服务器、`.npmrc` 配置 |
| [安装配置](./installation) | `@agile-team/vscode-config` 一键同步编辑器环境 + 团队插件介绍 |
| [项目结构](./project-structure) | 目录结构说明、各层职责、关键配置文件 |
| [规范约定 ①–③](./01-toolchain) | 工具链、代码结构、注释规范 |
| [规范约定 ④–⑦](./04-coding-basics) | 编码基础、日志、安全、配置管理 |
| [规范约定 ⑧–⑨](./08-git) | Git 工作流、TypeScript 规范 |
| [规范约定 ⑩–⑪](./10-pinia) | Pinia 状态管理、表单校验 |
| [基本规范（约定俗成）](./development-standards) | 命名、目录、变量等团队约定速查 |

---

## 联系我们

- **团队内部沟通**：飞书 — 杨晨誉 | 仲于 | 马佳瑞 | 胥庆玉
- **评论区留言**：页面底部 Waline 评论区