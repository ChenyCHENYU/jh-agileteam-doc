---
title: 项目创建与接手
description: 跟着金恒脚手架的实际终端记录创建 PC 或移动 H5 应用，或按仓库基线接手已有工程。
pageClass: guide-page
---

# 项目创建与接手

先确认本次交付的端型和联调环境。新建业务项目从[选择工程入口](#new-project)开始，拿到已有仓库的同学直接看[如何接手](#take-over)。Node.js、pnpm 和 Git 的版本可先按[开发环境](./environment)核对。

## 新建项目 {#new-project}

| 本轮要交付什么 | 从哪里开始 |
| --- | --- |
| **PC 管理端业务子系统** | 用金恒脚手架选 PC 平台业务模块模板。提前确认平台模块标识、开发端口和联调入口。 |
| **移动端 H5 业务应用** | 用金恒脚手架选移动端 H5 模板。按任务确认是独立访问，还是从移动平台宿主进入。 |
| **平台基座（按需）** | 由平台同事提供基座工程、分支和接入信息。[查看移动基座结构](./project-types#mobile-base) |
| **Java 后端（按需）** | 有独立服务需求时，由项目组技术经理确认服务边界及模板或仓库来源。暂无独立服务时，先用双方确认的接口或 Mock 联调前端。[查看后端工程入口](./project-types#backend) |

### 用脚手架配置 PC 或 H5 {#scaffold}

下面以 `demo-orders-web` 为例。截图来自本地模板的实际交互记录，项目名称和联调地址均为示例。

#### 选择模板与创建方式 {#choose-template}

在准备存放项目的父目录里启动脚手架。创建 H5 时，把命令里的项目名换成你的 H5 项目名，再选择移动端 H5 模板。

```bash
npx @agile-team/jh4j-cloud-cli create demo-orders-web
```

用方向键选模板，按回车继续。团队推荐值已适用时选**快速创建**。需要指定模块标识、应用标题、端口或本地联调地址时选**自定义创建**。命令里省略项目名时，向导还会让你确认名称。

<figure class="scaffold-capture">
  <button type="button" data-image-preview aria-label="放大查看脚手架模板选择" class="scaffold-capture-button">
    <img src="/images/guide/scaffold/template-menu.webp" width="1580" height="504" loading="lazy" decoding="async" alt="金恒脚手架模板选择，使用方向键在 PC 平台业务模块和移动端 H5 模板间切换">
  </button>
  <figcaption>脚手架终端记录，使用方向键选 PC 或移动端 H5 模板。点击放大。</figcaption>
</figure>

#### 填写项目配置 {#project-configuration}

| 向导中的字段 | 本次演示 | 你的项目用什么值 |
| --- | --- | --- |
| 模块标识 | `orders` | PC 子系统用项目组确认的平台模块标识。移动 H5 用向导生成的默认配置，宿主接入信息按项目约定核对。 |
| 应用标题 | 订单中心（示例） | 用本次业务模块的显示名称。 |
| 开发端口 | `8123` | 选本机可用端口。已约定联调入口时，和启动配置对齐。 |
| 本地联调地址 | `http://127.0.0.1:10010` | 填本机服务的实际监听地址。使用远端联调时，生成后核对目标环境的网关配置。 |
| Git 与代码质量规范 | 启用 | 按项目组约定选择。确认后查看生成结果里的配置，再进入依赖安装。 |

<figure class="scaffold-capture">
  <button type="button" data-image-preview aria-label="放大查看脚手架的 PC 自定义创建配置" class="scaffold-capture-button">
    <img src="/images/guide/scaffold/project-configuration.webp" width="1580" height="794" loading="lazy" decoding="async" alt="实际 PC 自定义创建界面，已填写模块 orders、示例标题、端口 8123 和本地联调地址，并选择启用 Git 与代码质量规范">
  </button>
  <figcaption>PC 自定义创建终端记录。生成前核对模块标识、端口和联调地址。</figcaption>
</figure>

#### 核对生成结果并首次运行 {#first-run}

看到「创建成功」后，进入终端给出的目录。先看 `project.config.json` 的模块标识、端口和联调配置，再用 `.jhlc/project.json` 核对所用模板和生成参数。结果面板出现「依赖待安装」时，在项目目录安装锁定依赖。

<figure class="scaffold-capture">
  <button type="button" data-image-preview aria-label="放大查看 PC 项目生成结果" class="scaffold-capture-button">
    <img src="/images/guide/scaffold/pc-result.webp" width="1580" height="794" loading="lazy" decoding="async" alt="PC 示例项目创建成功，终端显示生成目录、依赖待安装、下一步命令和应用与联调地址">
  </button>
  <figcaption>PC 项目生成结果。演示使用了 <code>--skip-git</code>，本机目录已简化。</figcaption>
</figure>

::: details 查看移动 H5 项目生成结果

<figure class="scaffold-capture">
  <button type="button" data-image-preview aria-label="放大查看移动 H5 项目生成结果" class="scaffold-capture-button">
    <img src="/images/guide/scaffold/h5-result.webp" width="1580" height="794" loading="lazy" decoding="async" alt="使用本地发布模板生成的移动 H5 示例项目，终端显示生成目录、待安装依赖、启动命令和开发端口">
  </button>
  <figcaption>使用本地发布模板实际生成的 H5 示例。演示使用了 <code>--skip-git</code>。</figcaption>
</figure>

:::

将示例目录替换成脚手架生成的目录。下面的命令适用于带 `pnpm-lock.yaml` 的新工程。若生成时跳过标准配置（`--no-standards`）且目录里没有锁文件，首次改用 `pnpm install` 生成锁文件。已有仓库锁文件校验失败时，先核对分支和 pnpm 版本。平台依赖和私有包源见[安装锁定依赖](./environment#frontend-install)。

```bash
cd demo-orders-web
pnpm install --frozen-lockfile
pnpm dev
```

- **PC 子系统**打开对应平台菜单，核对子系统加载和首个业务请求。[PC 联调方式](./environment#pc-start)
- **移动 H5**先打开终端给出的本地地址，验证页面与首个请求。接入平台基座时，再从宿主入口核对登录上下文和返回路径。[移动 H5 运行预设](./environment#mobile-h5)

目录重名时，选新的项目名再生成。出现「生成配置与创建计划不一致」时，核对 CLI 和模板来源，使用项目组确认的兼容模板版本。完整参数、配置文件和生成预览见[脚手架创建项目文档](/scaffold/create)。

## 接手现有工程 {#take-over}

从项目组给出的仓库和目标分支开始。需要新增独立子工程时，先向技术经理确认它的仓库和边界，再走上面的脚手架流程。

1. **拿齐接手信息。** 确认仓库、开发分支、目标环境、接口对接人和本次要改的模块。[开工资料清单](./project-readiness#project-information)
2. **按仓库的配置跑起来。** 查看所在分支的 README、工具版本、锁文件和启动脚本，按仓库说明启动。
3. **先验证现有行为。** 用项目组给的测试角色走一遍目标菜单、宿主入口或接口。把已经存在的异常记下来，方便区分基线问题和本次改动。
4. **定位改动范围。** 按[工程结构](./project-types)找到页面、路由或 Java 模块，查同类实现、对应接口和最小回归范围。遇到启动或联调问题时，按[疑难杂症](/views/troubleshooting/)排查。

## 开始开发 {#development}

工程能运行、联调环境和改动入口已确认后，用[细部设计](./detailed-design)对齐需求、接口和验收条件，再按[开发与 UI 规范](./development-tasks)实现。有新增组件或工具的需求时，从[组件与依赖选用](./development-tasks#reuse)查适用范围。

<style scoped>
.scaffold-capture {
  width: min(100%, 49rem);
  margin: 1.25rem 0 1.5rem;
}

.scaffold-capture-button {
  display: block;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
}

.scaffold-capture-button img {
  display: block;
  width: 100%;
  height: auto;
}

.scaffold-capture figcaption {
  margin-top: .5rem;
  color: var(--vp-c-text-2);
  font-size: .8125rem;
  line-height: 1.6;
}
</style>
