---
title: 工程结构
description: 了解 PC 管理端、移动 H5、移动端基座和 Java 后端的目录、代码入口与职责。
pageClass: guide-page
---

# 工程结构

按项目类型查看代码放在哪、各目录负责什么。路径来自团队模板和脱敏后的存量工程。

<div class="project-entry-grid">
  <a class="project-entry" href="#pc">
    <strong>PC 管理端 <span aria-hidden="true">↘</span></strong>
    <span>平台菜单与业务页面如何对应，页面文件各管什么。</span>
  </a>
  <a class="project-entry" href="#h5">
    <strong>移动端 H5 <span aria-hidden="true">↘</span></strong>
    <span>路由、业务页面、接口模块和宿主适配放在哪。</span>
  </a>
  <a class="project-entry" href="#mobile-base">
    <strong>移动端基座 <span aria-hidden="true">↘</span></strong>
    <span>门户页面、应用登记和 WebView 分别由谁维护。</span>
  </a>
  <a class="project-entry" href="#backend">
    <strong>Java 后端 <span aria-hidden="true">↘</span></strong>
    <span>Maven 模块怎样组织，接口、业务逻辑和数据访问如何分层。</span>
  </a>
</div>

## PC 管理端 {#pc}

平台提供菜单、权限和页面装载，业务子系统把自己的页面放在 `src/views/`。例如，平台菜单配置的组件路径 `./template/demo/list/index.vue`，对应 PC 模板中的 `src/views/template/demo/list/index.vue`。

| 目录或文件 | 职责 |
| --- | --- |
| `src/main.ts`、`src/main-core.ts` | Vue 应用入口，接入平台运行时并挂载应用。 |
| 页面目录的 `index.vue` | 放筛选区、表格、按钮、弹窗等页面结构。 |
| 同目录的 `data.ts` | 放查询项、表格列和页面交互逻辑。 |
| 同目录的 `api.md`（如有） | 记录接口方法、参数、响应和权限码。 |
| `src/components/` | 放子系统内复用的组件。模板用 `global/` 和 `local/` 区分全局组件和局部组件。 |
| `project.config.json`、`vite/config/` | 脚手架生成的项目参数与 Vite 构建配置。 |

[PC 路由与权限](/frontend/pc/architecture/routing-permission-state) · [平台组件和运行时](/views/ecosystem/foundation)

## 移动端 H5 {#h5}

H5 模板把路由、页面和接口函数分开放。以「客户档案」为例，`/customerArchive` 在 `src/router/modules.mjs` 注册，指向 `src/views/demo/customer/index.vue`，列表接口函数位于 `src/api/customer.ts`。

| 目录或文件 | 职责 |
| --- | --- |
| `src/router/` | 注册页面路由，处理路由守卫与权限跳转。 |
| `src/views/`、`src/components/` | 分别存放业务页面与可复用组件。 |
| `src/api/`、`mock/` | 分别存放接口调用函数与演示响应定义。 |
| `build/app-profiles.json` | 定义各运行预设的首页、Tab 和模块开关。 |
| `src/platform/mbase/` | 在 H5 子应用侧处理宿主适配、公司上下文和导航。 |

[H5 路由规范](/frontend/mobile-h5/route-register) · [H5 运行库与桥接](/frontend/mobile-h5/h5-core/)

## 移动端基座 {#mobile-base}

移动端基座是 uni-app 门户，负责工作台、统一登录、子应用容器和设备桥接。子应用以 `appId` 在门户登记，自己的业务页面和业务逻辑仍放在各自的工程里。基座仓库和使用分支由平台同事提供。

| 目录或文件 | 职责 |
| --- | --- |
| `src/pages.json` | 注册门户页面，例如首页、登录页和个人中心。 |
| `src/pages/index/` | 工作台界面和应用点击入口。 |
| `src/config/portal-apps.ts` | 应用登记、可见性规则和子应用地址组装。 |
| `src/pages/webview/` | 子应用容器，以及导航、页面状态和宿主能力协议。 |
| `src/manifest.json` | uni-app 多端应用配置。 |

[基座完整目录](/frontend/mobile-uniapp/#目录结构) · [子应用接入文档](/frontend/mobile-uniapp/quick-access)

## Java 后端 {#backend}

根 `pom.xml` 聚合各业务模块。采用实体与服务拆分的工程，每个业务模块里有 `*-entity` 和 `*-service`，实际模块名以该工程的 POM 为准。

| 模块或文件 | 职责 |
| --- | --- |
| `*-entity` | 放业务实体和可供其他模块依赖的数据模型。 |
| `*-service` 中的 `*Application.java` | 对应业务服务的启动类。 |
| `controller/`、`service/`、`mapper/` | Controller 定义接口，Service 承载业务规则，Mapper 负责数据访问。通常在各业务包内按这几层组织代码。 |
| `src/main/resources/mapper/` | 存放使用 XML 编写的 SQL 映射。 |
| `src/main/resources/bootstrap.yml` | 存放服务启动配置，例如应用名与配置中心接入。 |

[后端服务架构](/backend/architecture)

<style scoped>
.project-entry-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-block: 22px;
}

.vp-doc a.project-entry {
  display: grid;
  gap: 6px;
  padding: 14px 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.6;
  text-decoration: none;
}

.project-entry strong {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: var(--vp-c-text-1);
  font-size: 16px;
}

.project-entry strong span {
  color: var(--vp-c-brand-1);
}

.vp-doc a.project-entry:hover,
.vp-doc a.project-entry:focus-visible {
  border-color: var(--vp-c-brand-1);
}

@media (max-width: 640px) {
  .project-entry-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
