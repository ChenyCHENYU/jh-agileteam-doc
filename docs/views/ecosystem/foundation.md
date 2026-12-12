---
title: 金恒平台依赖
description: 金恒 PC 微前端模板和两个 PC 项目使用的 @jhlc 平台依赖。
---

# 金恒平台依赖

金恒 PC 微前端模板由 `jh4j-ui-template` 提供，使用 `@jhlc` 内部制品库的组件、样式、资源和运行时。

## 模板与项目

- [金恒 PC 微前端模板](/frontend/pc/)用于新建接入金恒平台的 PC 子系统。使用 [脚手架创建项目](/scaffold/create)，或查阅 [模板仓库](https://github.com/ChenyCHENYU/jh4j-ui-template)。
- `wl-ui-produce` 和 `wl-ui-public` 直接依赖 `@jhlc/common-core`。它们与模板采用相同的直接锁定版本，具体版本见 [金恒平台目录](/views/ecosystem/#platform)。
- `wl-ui-public` 还从 `@jhlc/common-resource` 间接引入旧版 `@jhlc/common-core`。排查依赖差异时，从锁文件区分根项目的直接依赖和资源包的传递依赖。

## 平台包的用途

| 包 | 项目中用来做什么 |
|---|---|
| `@jhlc/common-core` | 提供 `jh-button`、`jh-select` 等 [PC 平台组件](/frontend/pc/components/jh-button) |
| `@jhlc/platform` | 在 `wl-ui-public` 中初始化平台运行环境 |
| `@jhlc/jh-ui` | 提供 `wl-ui-public` 引入的 Element Plus 平台样式 |
| `@jhlc/common-resource` | 初始化静态资源和平台图标 |
| `@jhlc/types` | 提供业务数据类型、请求方法枚举和通用数据结构 |
| `@jhlc/utils` | 提供平台工程共用的内部工具 |

表单规则见[表单校验](/views/ecosystem/#forms)。移动端模板、门户基座和桥接运行库见[移动端](/views/ecosystem/#mobile)。
