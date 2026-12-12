---
title: 开工前准备
description: 确认项目干系人和对接路径，再按清单准备环境、网络、仓库、构建和联调资料。
pageClass: guide-page
---

# 开工前准备

先确认[本项目的对接人](#stakeholders)，再向技术经理确认**负责哪个模块、本轮在哪套环境联调**。拿到资料后，在自己实际使用的开发机或云桌面核对入口和权限。

## 先拿到项目资料 {#project-information}

<nav class="readiness-checklist" aria-label="开工资料清单">
  <ol>
    <li><a href="#project-environments"><strong>环境信息表</strong><span>确认 DEV、SIT、UAT、PRD 的用途和本轮环境</span></a></li>
    <li><a href="#domains"><strong>域名信息表</strong><span>拿到对应环境的应用域名和访问范围</span></a></li>
    <li><a href="#inventory-example"><strong>微服务信息表</strong><span>查 Nacos、数据库和本次改动涉及的组件</span></a></li>
    <li><a href="#ip-access-verification"><strong>IP 开通验证表</strong><span>查目标 IP 和端口，确认哪几个端口实际连通</span></a></li>
    <li><a href="#stakeholders"><strong>干系人清单</strong><span>确认技术、运维、需求、质量和进度各由谁负责</span></a></li>
    <li><a href="#gitlab"><strong>GitLab 仓库与分支</strong><span>确认仓库、开发分支和合并目标</span></a></li>
    <li><a href="#jenkins"><strong>Jenkins 作业</strong><span>确认所属模块、Job 名称和作业权限</span></a></li>
    <li><a href="#package-registries"><strong>制品库访问</strong><span>确认 npm 或 Maven 包源和读取权限</span></a></li>
    <li><a href="#integration"><strong>联调资料与测试权限</strong><span>拿到接口契约、测试角色、数据和对接人</span></a></li>
  </ol>
</nav>

## 环境信息表 {#project-environments}

标准项目通常按下面四套环境整理资料。先认清环境标识，再用同一个标识去找域名、依赖服务和 Jenkins 作业。

| 环境 | 放什么工作 | 开工时确认 |
| --- | --- | --- |
| **DEV · 开发** | 日常开发、自测与本地联调 | 本轮从哪里启动，开发请求走哪个网关或 Mock。 |
| **SIT · 集成测试** | 前后端与外部系统联调、集成测试 | 哪个版本供本轮联调，应用入口和依赖服务是否都指向 SIT。 |
| **UAT · 用户验收** | 业务方按验收用例验证 | 本轮验收的版本、测试角色和数据由谁准备。 |
| **PRD · 生产** | 正式业务运行 | 目标应用和版本从哪里核对，生产操作走哪个发布流程。 |

项目另设 **PRE · 预发布** 时，向项目组单独确认它的用途和入口。把本轮环境写进任务或联调记录，域名、配置与验证结果都沿用这个标识。

## 域名信息表 {#domains}

打开项目的「子域名确认清单」，先按**环境/分类**找到本轮环境，再按**平台/服务**定位本模块。接着看这一行的外网子域名、内网域名，以及「外网 HTTPS」和「内网必要性」两列。图里同一套 PRD 环境有多条记录，选入口时要同时核对环境和服务。

<figure class="readiness-capture">
  <button type="button" data-image-preview class="readiness-capture-button" aria-label="放大查看脱敏后的子域名确认清单">
    <img src="/images/guide/domain-register-guide.webp" width="1431" height="512" loading="lazy" decoding="async" alt="原子域名确认清单节选，保留平台和服务名称、环境记录及内外网标记，遮盖域名前缀、域名中的品牌部分与服务器 IP">
  </button>
  <figcaption>子域名确认清单原表节选。平台/服务名称和内外网标记保留，域名前缀、品牌部分和服务器 IP 已遮盖。点击放大。</figcaption>
</figure>

向维护人确认哪个域名用于打开页面，哪个入口用于接口联调，以及该入口要求内网还是 VPN。用开发机或云桌面打开约定的应用入口，确认它对应本轮环境。

## 微服务信息表 {#inventory-example}

打开同一环境的「微服务应用环境信息」页签。图中是实际 SIT 表，按组件名称查访问地址及授权。涉及哪些组件，就按该服务的配置逐项确认。

<figure class="readiness-capture">
  <button type="button" data-image-preview class="readiness-capture-button" aria-label="放大查看脱敏后的 SIT 微服务信息表">
    <img src="/images/guide/sit-environment-redacted.webp" width="1473" height="968" loading="lazy" decoding="async" alt="SIT 微服务信息表的真实截图，保留 MySQL、Redis、Nacos、Kuboard、RocketMQ、XXL-Job、应用、Kibana、kkFileView 和 Elasticsearch 各行，访问地址、账号及密码均已遮盖">
  </button>
  <figcaption>SIT 微服务信息表原图节选。地址、账号和密码已遮盖。点击放大。</figcaption>
</figure>

| 当前任务 | 查表与验证 |
| --- | --- |
| 跑页面和接口 | 查第 7 行「应用」。以约定的域名打开目标菜单，再确认首个业务请求进入本轮环境。 |
| 启动 Java 服务 | 查第 3 行 Nacos，以及本服务使用的 MySQL、Redis 等依赖。找服务维护人确认 Namespace、Group、Data ID 和目标库，再从启动日志核对加载与注册情况。 |
| 联调专项能力 | 消息查 RocketMQ，调度查 XXL-Job，文件预览查 kkFileView，应用日志查 Kibana。先确认本模块用的是哪个资源，再在授权范围内验证。 |

配置应落在哪一层，见[配置分层与多环境管理](/backend/standards/25-config-layering)。

<div id="network-access"></div>

## IP 开通验证表 {#ip-access-verification}

从域名表或微服务表找到目标入口后，打开项目的**现场 VPN 端口开放一览**，按**环境、目标 IP、目标端口**定位记录。用实际工作的开发机、云桌面或构建节点核对接入路径，确认表里的验证结果适用于当前访问起点。

<figure class="readiness-capture">
  <button type="button" data-image-preview class="readiness-capture-button" aria-label="放大查看脱敏后的 IP 开通验证表">
    <img src="/images/guide/ip-access-verification.webp" width="1410" height="258" loading="lazy" decoding="async" alt="现场 VPN 端口开放一览节选，保留 DEV 已开放、SIT 部分开放、UAT 未开放三条实测记录，目标 IP 和端口号均已遮盖">
  </button>
  <figcaption>从现场 VPN 端口开放一览选取三条实测记录。保留端口数量和状态，遮盖具体 IP 与端口。点击放大。</figcaption>
</figure>

| 实测状态 | 接下来查什么 |
| --- | --- |
| **已开放** | 确认本次所需的端口在「已开放端口」列，随后从当前终端打开目标服务，验证登录和联调。 |
| **部分开放** | 逐个核对所需端口。图中的 SIT 记录共验证两个端口，只开放了一个，要看本模块用的端口具体在哪一列。 |
| **未开放** | 把访问起点、目标环境和所需 IP、端口发给技术经理，由技术经理协调运维经理开通。收到结果后，从原访问起点复验。 |

接入路径变化或实测记录较早时，请技术经理协调运维复核。先核对网络通达，再排查代理、鉴权或应用配置。

## 干系人清单 {#stakeholders}

开工时在项目资料里登记每个角色的**负责人、负责范围和对接渠道**。同一人兼任多个角色时，按事项标清他负责的范围。

| 角色 | 负责什么 | 哪些事找他 |
| --- | --- | --- |
| **技术经理** | 技术管理、方案与模块分工、技术风险，统一与运维经理对接 | 确认开发范围和联调环境，协调跨模块技术问题，提出环境、权限或发布支持需求。 |
| **运维经理** | 环境资源、网络与账号权限、部署与运行保障 | 接收技术经理确认的申请，协调 VPN、IP 和端口开通，反馈权限、部署及验证结果。 |
| **业务经理** | 需求范围、业务规则与业务验收口径 | 确认功能边界、规则歧义、需求变更与验收场景。 |
| **测试经理** | 质量管理、测试安排、缺陷跟进与回归结论 | 确认提测条件、测试范围、缺陷优先级和质量结论。 |
| **项目经理** | 项目进度、里程碑和跨团队协调 | 确认交付时间、跟进阻塞事项，协调影响进度的依赖。 |

**运维事项的对接路径是开发 → 技术经理 → 运维经理。** 开发说明目标环境、需要的资源和用途，技术经理核对范围后与运维经理对接。结果由技术经理反馈给开发，开发从实际工作环境复验。

<div id="access"></div>

## GitLab 仓库与分支 {#gitlab}

拿到**模块对应的仓库、开发分支、MR 目标分支和项目角色**。跨前后端时把两个仓库分别确认清楚。

用本人账号打开仓库和分支，确认能拉取代码。需要提审时，再确认个人分支的推送权限和 MR 目标。

## Jenkins 作业 {#jenkins}

拿到**模块对应的 Job、构建分支或参数、部署目标环境和权限范围**。同一模块在不同环境的 Job 可能不同，按环境信息表上的标识确认。

打开对应 Job，核对最近一次构建记录和检查报告。需要触发作业时，先确认权限和目标环境。[流水线接线与核验](/views/ecosystem/gate#流水线接线-gitlab-jenkins)

## 制品库访问 {#package-registries}

前端查仓库的 `.npmrc` 和用到的包作用域。Java 查 Maven 的 `settings.xml` 和项目所需的制品库。向项目组确认本轮需要的包源及读取权限。

在开发终端按仓库约定安装依赖，确认所需私有包可下载，再继续[开发环境配置](./environment)。

## 联调资料与测试权限 {#integration}

确认**接口契约或 Mock、联调对接人、测试角色、目标菜单和测试数据**。还要约定这一轮先跑通哪条业务路径，以及成功和失败怎么判断。

用目标角色走一遍约定的入口，核对一个关键请求或 Mock 响应。账号和凭据从项目组指定渠道领取，资料清单登记权限状态和负责人。

## 开始配置前检查 {#ready}

- 本轮的环境已选定，域名、组件依赖、构建目标和测试账号都与它对应。
- 仓库能拉取、需要的依赖能下载、联调入口能访问。
- 需求、技术、运维、测试和进度的负责人已明确。待开通或待确认事项已有人跟进。

准备好后进入[开发环境](./environment)。开始实现前按[细部设计](./detailed-design)核对需求、接口和验收条件。

<style scoped>
.readiness-checklist ol {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.625rem;
  padding: 0;
  list-style: none;
}

.readiness-checklist li {
  margin: 0;
}

.readiness-checklist a {
  display: grid;
  gap: 0.2rem;
  height: 100%;
  padding: 0.75rem 0.875rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  text-decoration: none;
}

.readiness-checklist a:hover {
  border-color: var(--vp-c-brand-1);
}

.readiness-checklist span {
  color: var(--vp-c-text-2);
  font-size: 0.875rem;
  line-height: 1.5;
}

.readiness-capture {
  width: min(100%, 48rem);
  margin: 1.25rem 0 1.5rem;
}

.readiness-capture-button {
  display: block;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
}

.readiness-capture-button img {
  display: block;
  width: 100%;
  height: auto;
}

.readiness-capture figcaption {
  margin-top: 0.5rem;
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  line-height: 1.6;
}

@media (max-width: 560px) {
  .readiness-checklist ol {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
