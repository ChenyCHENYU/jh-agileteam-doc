---
description: "使用 Robot H5 项目内置的七项 Skill，核对路由、Mock、应用预设和联调结果。"
---

# 移动端 H5 Skills 使用指南

<AuthorTag :authors="['XieFei','MaJiaRui']" />

## 安装与初始化

用[脚手架创建 H5 工程](/scaffold/create)，或打开已有 H5 业务仓库。先确认项目根目录和分支，再检查工程自带的 AI 规则。

### 环境前置

新模板使用 Node.js 22.13 起的 22.x 或 24.x，推荐 24。按 `package.json` 的 `packageManager` 选择 pnpm，模板指定 `pnpm@11.8.0`。在有锁文件的工程中执行以下命令。

```bash
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm dev
```

### 安装 Skill 体系

Robot H5 已在 `AGENTS.md` 登记七项 Skill。以新增页面为例，先检查 `.github/skills/page-codegen/skills.md` 和 `.github/skills/route-register/skills.md`，再让编辑器按目标页面加载对应规则。存量分支缺少这些文件时，先跟项目维护者核对模板来源和分支。完整清单见[H5 Skills 集合](./skills)。

### 与 PC 端初始化的关键差异

| 任务 | 在 H5 工程中查哪里 |
| --- | --- |
| 业务页面与样式 | 同类页面的 `index.vue`、`index.scss`、`data.ts`，以及移动端 Vant 组件和设计令牌 |
| 路由与入口 | `src/router/modules.mjs` 定义页面，`build/app-profiles.json` 选择首页、Tab 和账号模块 |
| 运行环境 | `build/environments.json` 决定接口、部署路径和可信宿主来源 |
| 设备与宿主 | [@robot-h5/core](./h5-core/) 提供设备能力，[移动基座](../mobile-uniapp/)提供宿主接入约定 |

::: tip 钉钉 / 微信 WebView
Robot_H5 可运行于钉钉、微信 WebView 及原生 App 内嵌。钉钉 JSAPI 桥接与鉴权细节参见 [钉钉集成](../mobile-uniapp/dingtalk)。
:::

---

## 工作流 A：从原型生成 H5 页面（最常用）

以新增一个列表、详情和录入表单为例，先确认字段、编辑权限与返回行为。

```
Step 1  发送 Axure HTML / 设计稿 / 截图描述
        "帮我扫描这些原型，生成移动端页面"

Step 2  prototype-scan → 输出 page-spec.json（移动端卡片布局骨架）

Step 3  确认 page-spec（检查字段、卡片层级、交互意图）

Step 4  api-spec → 输出 docs/api-spec/{module}.md（接口规格文档）
        移动端独有步骤：前后端字段/类型/示例对齐

Step 5  api-contract → 输出 src/api/{module}.ts（TypeScript 调用代码）

Step 6  mock-gen → 输出 mock/{module}.ts + data.ts 常量
        双产物：data.ts 类型常量 + vite-plugin-mock 端点

Step 7  page-codegen → 输出 views/{domain}/{module}/ 三文件组
        index.vue（模板+逻辑）+ index.scss（BEM+令牌）+ data.ts（类型+常量）

Step 8  route-register → 在 src/router/modules.mjs 注册业务路由
        如需首页或 Tab 入口，同步核对 build/app-profiles.json

Step 9  运行 pnpm type-check 和 pnpm template:validate，再用 pnpm dev 验证页面与 Mock
```

> **与 PC 端的差异**：移动端将 PC 端的 `api-contract` 拆为 **api-spec（规格文档）+ api-contract（代码）** 两步，并把 **mock-gen、route-register** 各独立为一步。

---

## 工作流 B：接口 Mock 与联调

> 后端接口未就绪时，先用 Mock 联调，再切换真实接口。

```
Step 1  生成 Mock
        "生成 mock" / "补充模拟数据" → ⑥ mock-gen
        产出 mock/{module}.ts（端点）+ data.ts 常量池

Step 2  本地验证
        pnpm dev 默认使用 demo 预设，核对 /api 请求、异常分支和列表刷新

Step 3  联调真实接口（按运行方式二选一）
        独立 H5 在 Bash / Git Bash 中执行 ROBOT_H5_PROFILE=standalone pnpm dev
        基座子应用执行 pnpm dev:integrated，使用 SIT 配置从宿主进入
        核对网络请求的目标环境、菜单权限与登录状态
```

::: warning Mock 数据规范
- Mock 端点必须引用 `dataPool` 常量，**禁止硬编码响应**
- API 路径须与 `src/api/*.ts` 完全一致（审计 P0 项）
- 数据量 6-10 条，需覆盖所有状态枚举值
:::

---

## 工作流 C：规范审计

> 对已生成或存量代码执行三级审计：**P0 Error → P1 Warning → P2 Info**。

```
Step 1  触发审计
        "审计规范" / "代码检查" → ⑦ convention-audit

Step 2  AI 扫描目标目录下所有 .vue / .scss / .ts 文件

Step 3  逐项检查：
        P0  三文件分离 / defineOptions / 接口路径 / 类型定义 / Mock 数据池 / 路由注册 / 组件导入
        P1  设计令牌（禁止硬编码颜色）/ BEM 命名 / 安全区 / 枚举覆盖 / keepAlive 策略
        P2  间距网格（4px）/ 字号梯度 / import 顺序 / JSDoc / 文件命名

Step 4  输出审计报告 + 结论（✅ 通过 / ❌ 存在 P0）
```

移动端审计相比 PC 端额外强化：**设计令牌检查**（`var(--ds-*)`）、**底部安全区**（`env(safe-area-inset-bottom)`）、**字号/间距梯度**。详见 [⑦ 规范审计](./convention-audit)。

---

## 与 PC 端的差异

| 维度 | PC 端 | 移动端 H5 |
|------|-------|----------|
| 规则来源 | 目标 PC 项目已接入的 Kit | H5 项目 `AGENTS.md` 指向的规则文件 |
| 接口与 Mock | 按 PC 项目接口契约执行 | `api-spec` 与 `api-contract` 分开处理，`mock-gen` 提供演示数据 |
| 菜单与路由 | 平台菜单与模块联邦 | 本地注册路由，正式预设核对服务端菜单与操作权限 |
| 页面交互 | 查询区、工具栏、表格等 | 移动列表、表单、安全区和宿主返回 |

---

## 7 个 Skill 触发词速查

| 操作 | 触发方式 | Skill |
|------|---------|-------|
| 扫描移动端原型 | "扫描原型"、"解析设计稿" | ① prototype-scan |
| 生成接口规格文档 | "生成 api-spec"、"接口字段说明" | ② api-spec |
| 生成 API 调用代码 | "生成接口"、"生成 api 代码" | ③ api-contract |
| 生成移动端页面 | "生成页面"、"帮我写页面" | ④ page-codegen |
| 注册路由 | "注册路由"、"添加菜单" | ⑤ route-register |
| 生成 Mock 数据 | "生成 mock"、"补充模拟数据" | ⑥ mock-gen |
| 规范审计 | "审计规范"、"代码检查" | ⑦ convention-audit |

---

## 钉钉集成

Robot_H5 支持以 standalone 独立运行，也可作为 `wl-mbase`（Uniapp 跨端）子应用集成运行。当 H5 页面嵌入**钉钉**容器时，需处理 JSAPI 鉴权、容器适配与原生能力桥接。

钉钉 JSAPI 接入、鉴权流程、容器差异化代码等详细约定，请参阅：

- [钉钉集成](../mobile-uniapp/dingtalk) — JSAPI 鉴权、容器适配、原生桥接
- [Uniapp 应用集成](../mobile-uniapp/app-integration) — mbase 子应用集成模式

::: tip 跨端适配
`wl-mbase` 基于 Uniapp，编译产物可同时部署到 H5 / 微信小程序 / 钉钉小程序。条件编译 `#ifdef H5` / `#ifdef MP-WEIXIN` 用于平台差异化代码。详见 [Uniapp 跨端适配要点](./skill-pipeline#wl-mbase-uniapp-跨端-适配要点)。
:::

---

> 📚 完整流水线对照参见 [AI Skill 流水线](./skill-pipeline) · 各 Skill 详细文档见左侧导航子页面
