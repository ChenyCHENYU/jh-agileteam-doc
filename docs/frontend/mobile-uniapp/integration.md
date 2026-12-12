---
outline: 2
---

# 移动端门户子应用接入

> 📦 来源：`wl-mbase` 仓库 `docs/集成文档.md`——本页以仓库为单一事实源，基座发版后同步刷新。

<AuthorTag :authors="['CHENY']" />

子应用从门户打开时，使用入口传入的登录态和当前公司。子应用负责业务路由、菜单和数据权限，业务后端负责发送消息及回写办理结果。

## 接入流程

1. [申请应用注册](#app-registration)时，提交应用 ID、移动地址、目标环境、运行端、可见角色和所需能力。
2. [配置子应用路由](#①-移动端入口路径统一部署在-mbase缩写-路径下)，统一部署和路由前缀，验证业务地址直开及刷新。
3. [初始化会话](#portal-session-bootstrap)，读取最新 Token 和公司，完成同步后再请求菜单、权限和业务数据。托管环境按[环境接入步骤](#1033-第二步在业务初始化前获取基座环境)初始化。
4. [联调时](#acceptance)从工作台和业务入口分别验证权限、异常提示和返回路径。

<a id="目录"></a>

## 按业务场景接入

| 场景                       | 接入章节                                                                        |
| -------------------------- | ------------------------------------------------------------------------------- |
| 通知、待办、钉钉卡片       | [消息分流与地址字段](#message-routing) · [消息发送与钉钉直达](#message-publish) |
| 审批办理、只读业务详情     | [审批参数、业务页和办结](#approval-integration)                                 |
| 拍照、相册、水印、弱网上传 | [媒体](#media) · [断点续传](#resumable)                                         |
| 定位、扫码、App/PDA 返回   | [宿主能力](#bridge) · [导航协议](#navigation)                                   |
| 微信访客                   | [访客权限与 openid](#visitor)                                                   |

[接口分类清单](#integration-apis) · [联调验收与排障](#acceptance)

<a id="overview"></a>

## 1. 应用注册

<a id="一整体架构"></a>
<a id="app-registration"></a>

向门户维护方提供以下信息：

| 要提供         | 填写内容                                                                              |
| -------------- | ------------------------------------------------------------------------------------- |
| 应用 ID 和地址 | 例如 `safety`、`/mbase/aq/`，附可访问的测试深链接。页面地址、构建前缀和路由前缀须一致 |
| 开放对象       | 目标环境、目标宿主、可见角色和联调账号。钉钉按 H5 入口接入                            |
| 宿主能力       | 按需列出拍照、上传、定位、扫码、签名等能力                                            |
| 特殊入口       | 需要钉钉卡片直达时提交业务路由前缀。需要微信访客或 openid 时说明用途和访问范围        |

能看到工作台入口后，再验证业务权限。入口不可见时先核对环境、宿主、角色和应用是否已开放。能看到入口但页面无权限时，由业务方核对当前公司下的菜单和数据权限。

<a id="basics"></a>

## 2. 免登、路由与公司上下文

使用 Robot_H5 的项目先检查模板已提供的免登、公司同步和导航能力，再按本章确认部署参数和业务权限。其它 H5 项目按下列顺序接入。启用了托管环境的项目先完成[环境初始化](#1033-第二步在业务初始化前获取基座环境)，再创建 API 客户端。

<a id="二免登sso实现原理"></a>

### 钉钉免登与子应用会话

门户通过 `requestAuthCode` 获取免登码并向平台换取系统 Token。子应用复用入口的 `portal_token`。 [钉钉免登方案](./dingtalk)

拍照、定位等设备能力由门户完成 JSAPI 签名。设备调用失败时按实际错误检查授权和上传接口。 [钉钉 JSAPI](#六钉钉-jsapi-鉴权)

内部子应用将 `portal_token` 作为 Bearer Token，按本章顺序加载公司、用户和权限。使用独立认证服务的应用，接入前与平台确认会话方案。

<a id="四h5-子应用侧改造清单"></a>
<a id="41-必须改否则免登不生效"></a>
<a id="①-移动端入口路径统一部署在-mbase缩写-路径下"></a>
<a id="_1-移动端入口路径统一部署在-mbase缩写-路径下"></a>

### 配置构建、路由和部署路径

以智慧安全为例，将 `/mbase/aq/` 同时用作构建基础路径、路由前缀和网关部署路径。History 路由的刷新与直达按[网关回退配置](#105-nginx-配置示例)处理。

```ts
// vite.config.ts
export default defineConfig({
  base: '/mbase/aq/',
  build: { outDir: 'aq' },
})

// router.ts
createRouter({
  history: createWebHistory('/mbase/aq/'),
  routes,
})
```

<a id="portal-session-bootstrap"></a>
<a id="②-login-入口检测到-portal_token-就直接进首页"></a>

### 初始化门户会话

在首个用户、菜单、权限或业务请求之前完成会话初始化。门户入口以本次 URL 的 Token 为准，覆盖本地旧登录态；独立访问沿用子应用自己的登录入口。下例中的认证、公司和权限方法替换为子应用自己的实现。

```ts
async function initializePortalSession() {
  const params = new URLSearchParams(window.location.search)
  if (params.get('from') !== 'portal') return

  const token = params.get('portal_token')
  const companyId = params.get('companyId') || ''
  const companyName = params.get('companyName') || ''

  if (!token) throw new Error('缺少门户会话，请从移动门户重新进入')
  if (requiresCompanyContext() && !companyId) {
    throw new Error('缺少公司上下文，请从移动门户重新进入')
  }

  // 初始化期间保持加载态，拦住旧账号和旧公司的业务请求。
  authStore.setToken(token)
  clearCachedUserAndPermissions()
  companyStore.setPortalCompany({ companyId, companyName })

  // 只有存量“当前公司”接口需要同步，使用当前门户 Token。
  if (companyId && usesServerCurrentCompany()) {
    await syncServerCompany(companyId)
  }
  await loadUserAndPermissions({ companyId })
}
```

`companyId` 按字符串传递。存量接口的同步方法使用 [`POST /hrms/user/changeCompany`](#94-数据刷新与存量接口兼容)。访客入口处理按[第 8 章](#visitor)执行。会话或公司初始化失败时显示[相应页面状态](#权限与异常页面协同-避免子应用空白)，401 按协议上报 `logout`。

<a id="③-路由守卫深链接进入时不强制跳登录页"></a>

#### 保留入口目标

路由守卫等待会话和权限初始化。工作台入口使用业务默认页，消息入口优先保留并校验原始业务路由及参数。无权限时展示无权限状态。验收时分别从工作台、消息列表和钉钉卡片进入，确认首页和业务深链接都到达预期页面。

<a id="④-允许被-iframe-嵌入nginx-配置"></a>

### 配置 iframe 来源（Nginx）

```nginx
# 删除或注释 X-Frame-Options
# add_header X-Frame-Options SAMEORIGIN;

# 改用 CSP 限制来源（推荐）
add_header Content-Security-Policy "frame-ancestors 'self' https://mobile-sit.example.com";
```

### 登录态与公司隔离

门户内的业务请求使用 `Authorization: Bearer <portal_token>`。子应用无需配置移动 OAuth 客户端，也不要为门户入口再调用 `sso_token_change`。公司切换继续使用当前 Token。

钉钉免登请求为 `GET /auth/dingtalk/login?code=<免登码>&client_id=<移动客户端ID>`。`client_id` 来自基座构建配置，标准移动环境使用 `hb_ydd`，PC 使用 `c1`。若移动请求带的是 `c1`，先核对所部署产物的客户端配置。钉钉免登只取得 access token，会话失效后由门户重新免登。

免登失败时记录环境、发生时间和接口错误码，交给认证平台核对。门户能进入、业务页报 401 时，先检查首个业务请求是否用了本次入口的 Token，再按会话协议处理。

<a id="九公司上下文透传"></a>
<a id="91-门户侧公司来源"></a>

### 公司上下文

公司级页面在加载业务数据前读取入口的 `companyId`。缺少公司参数时，请用户从门户重新进入。若工作台也缺少公司，让平台检查当前账号的 `userOrganizeInfo`，可按 `GET /hrms/user/getCurUser`、`GET /hrms/user/getById?id=<用户ID>` 的顺序定位，详见[接口清单](#integration-apis)。

<a id="92-子应用-url-参数"></a>
<a id="_92-子应用-url-参数"></a>

#### 子应用 URL 参数

| 参数             | 子应用怎么使用                                                |
| ---------------- | ------------------------------------------------------------- |
| `from=portal`    | 识别门户入口，选择门户会话初始化路径                          |
| `portal_token`   | 覆盖旧登录态，作为业务 API 的 Bearer Token                    |
| `user_id`        | 入口提供时可用于定位用户，身份与权限以服务端校验为准          |
| `companyId`      | 当前选择的公司 ID，按字符串处理，传给公司级业务和权限接口     |
| `companyName`    | 入口提供时用于展示，消息跳转的业务页可按 `companyId` 获取名称 |
| `mbase_host=app` | 基座在 App WebView 中设置，用于选择 App/PDA 导航和宿主协议    |

<a id="93-子应用读取方式"></a>

#### 在业务请求中使用门户上下文

入口初始化按[门户会话示例](#portal-session-bootstrap)读取。下面的权限请求路径是示例，替换为项目实际 API。显式公司上下文按接口约定传 `companyId`：

```ts
await request('/api/current-user/permissions', {
  headers: { Authorization: `Bearer ${authStore.token}` },
  params: { companyId: companyStore.companyId },
})
```

<a id="94-数据刷新与存量接口兼容"></a>
<a id="_94-数据刷新与存量接口兼容"></a>

#### 数据刷新与存量接口兼容

基座负责选择并透传公司上下文，不会替子应用调用业务接口，也不会修改子应用的菜单、权限和页面缓存。子应用必须在用户信息、权限菜单和业务列表加载前完成公司上下文初始化。

后端接口分为两类：

1. **显式上下文接口（推荐）**：每个公司级接口都携带 `companyId`，服务端使用 `portal_token + companyId` 校验权限并过滤数据，不依赖服务端可变的“当前公司”。
2. **存量当前公司接口**：接口本身没有 `companyId`，依赖平台保存的当前公司。进入业务页前调用 `POST /hrms/user/changeCompany?companyId=<本次公司>`，请求体 `{}`。确认业务成功码后再请求用户、菜单、按钮权限、字典和业务数据。收到 HTTP 200 仍需检查响应里的业务状态。

无论使用哪一种接口，子应用都复用基座传入的 `portal_token`，公司切换本身不换 Token，也不配置 `client_id/client_secret`。PC 与移动端是否隔离由认证平台根据 Token 所属客户端维护；SIT 中移动门户使用 `hb_ydd`，PC 使用 `c1`。`changeCompany` 必须携带当前 `portal_token`，认证平台据此只更新移动客户端会话下的公司上下文。

公司同步失败必须阻断业务首页，不能继续展示上一公司缓存，也不能静默回退到默认公司。Pinia、KeepAlive、localStorage 和 IndexedDB 中的业务缓存应清除或按 `companyId` 分区。

Robot_H5 模板已经内置上述闭环：默认 `server` 模式兼容平台存量接口，也支持 `explicit` 模式；提供 `withMbaseCompanyContext()` 显式追加公司参数和 `getMbaseCompanyScopedKey()` 隔离业务缓存。具体配置、诊断页和验收步骤见模板 `docs/mbase-integration.md`。

<a id="95-权限边界"></a>

#### 权限边界

`companyId` 是用户在门户选择的业务上下文，不是权限证明。子应用后端必须使用 `portal_token + companyId` 再次校验该用户是否有该公司权限，并据此返回菜单、按钮和数据范围。

`companyName` 只用于展示，例如页面顶部显示当前公司名称。不要用 `companyName` 做权限判断，也不要把它当作后端可信参数。

如果子应用没有收到 `companyId`，建议阻断进入业务首页并提示“缺少公司上下文，请从移动门户重新进入”，避免用户在错误公司或默认数据下继续操作。

---

<a id="44-不需要改"></a>

### 业务职责与接入范围

- 子应用自己的普通业务接口 — 照常工作；涉及公司数据/权限的接口需接收并校验 `companyId`
- 子应用自己的 UI/样式 — iframe 完全隔离
- 子应用内部路由 — H5/钉钉照常工作；App/PDA 仅按[导航协议](#navigation)上报标题和是否可返回，业务路由仍由子应用自己管理

<a id="navigation"></a>

## 3. 标题、返回与页面状态

| 运行方式           | 子应用要处理什么                                                                       |
| ------------------ | -------------------------------------------------------------------------------------- |
| H5 / 钉钉内嵌      | [同步路由标题](#⑤-h5--钉钉页面标题同步给门户)，跟随门户单头部规则                      |
| App / PDA WebView  | [上报标题和返回状态](#app-pda-双向返回导航-单头部规则适用于所有宿主)，响应基座返回指令 |
| 微信小程序 WebView | 按宿主单头部规则显示，业务错误由子应用本地状态页承载，状态消息可能延迟送达             |
| 独立访问           | 子应用负责自己的登录、头部和路由返回                                                   |

<a id="4.2-可选接入体验更好"></a>
<a id="42-可选接入体验更好"></a>
<a id="_42-可选接入体验更好"></a>

### 标题与返回接入

<a id="⑤-h5--钉钉页面标题同步给门户"></a>
<a id="_5-h5-钉钉页面标题同步给门户"></a>

#### H5 / 钉钉页面标题同步给门户

> 使用 **Robot_H5 v1.7.1+** 创建的 Vue 3 子应用已内置本节标题同步和
> [App/PDA 导航协议](#app-pda-双向返回导航-单头部规则适用于所有宿主)。业务只需为每个路由维护 `meta.title`，为 Tab/首页根路由维护
> `meta.mbaseRoot: true`，不要再次复制适配器。旧项目或其他技术栈按下方协议接入。

```ts
// 各环境显式配置，例如：https://mobile-sit.example.com
const MBASE_ORIGIN = new URL(import.meta.env.VITE_MBASE_ORIGIN).origin

router.afterEach(to => {
  window.parent.postMessage(
    { title: to.meta.title || document.title },
    MBASE_ORIGIN
  )
})
```

标题上报必须绑定在路由完成事件（如 `router.afterEach`、uni-app H5 的
`hashchange/popstate`）上，覆盖“进入新页面”和“返回已缓存页面”两个方向。
不要只在导航组件 `mounted/onMounted` 时上报：返回旧页面时组件通常不会重新挂载，
钉钉原生头部会因此保留后一页的标题。基座会在退出子应用后恢复工作台等自身页面
标题，但跨域条件下无法读取子应用内部路由，子应用仍须按当前路由重新上报。

<a id="⑥-apppda-单头部导航"></a>
<a id="⑥-apppda-双向返回导航单头部规则适用于所有宿主"></a>

#### App/PDA 双向返回导航（单头部规则适用于所有宿主）

> 本节的“原生返回双向协议”只对 `mbase_host=app` 生效，覆盖普通 App 和 Android PDA；H5、钉钉和微信小程序不启用该返回协议。单头部规则则适用于所有有宿主头部的 mbase 场景：子应用确认被 mbase 托管后隐藏自己的头部，并持续上报标题。不要只使用 `from=portal` 判断 App/PDA，因为 H5/钉钉入口同样携带该参数。

目标效果：

```text
进入子应用根页：首页原生头部（基座返回 + 当前标题）
进入子应用详情页：仍只有同一个原生头部，标题随路由更新
点击原生返回：详情页 → 子应用上一页；子应用根页 → 回到门户入口
独立浏览器打开子应用：保留子应用自己的 C_NavBar
```

职责固定如下：

| 职责                    | 基座         | 子应用                            |
| ----------------------- | ------------ | --------------------------------- |
| 显示 App/PDA 唯一头部   | 是           | 嵌入时隐藏自己的头部              |
| 决定页面标题            | 展示         | 用 `route.meta.title` 上报        |
| 判断是否处于业务根页    | 否           | 用 `route.meta.mbaseRoot` 上报    |
| 响应设备返回键/原生返回 | 下发返回指令 | 执行 `router.back()` 并确认新状态 |

基座自动在 App/PDA 子应用 URL 上追加：

```text
mbase_host=app&mbase_bridge_version=1
```

子应用分三步接入。Robot_H5 `v1.7.1+` 已完成以下步骤，业务项目不得再次复制；其他技术栈按协议实现。

<details>
<summary>非模板项目的 App/PDA 导航配置和示例</summary>

**第一步：配置可信门户与 App SDK 按需加载。** 安装 `@robot-h5/core@^1.2.0`，将官方 `uni.webview.1.5.8.js` 放到子应用 `public/vendor/`，并在 Core 配置中声明地址：

```ts
import { defineH5Config } from '@robot-h5/core'

export default defineH5Config({
  bridge: {
    platform: 'auto',
    mbase: {
      origin: import.meta.env.VITE_MBASE_ORIGIN,
      appBridgeTimeoutMs: 6000,
      appSdkUrl: `${import.meta.env.BASE_URL}vendor/uni.webview.1.5.8.js`,
    },
  },
})
```

各环境的 `VITE_MBASE_ORIGIN` 必须是精确来源（协议、域名和可选端口），禁止为 `*`。不要在 `index.html` 静态引入 SDK：Core 仅在 `mbase_host=app` 的 App/PDA 首次通信时插入脚本；普通 H5、微信和钉钉不下载、不执行，主 JS 也不包含 SDK 实现。`appSdkUrl` 应跟随 Vite `BASE_URL`，不要硬编码某个环境域名，也不要依赖公共 CDN。

**第二步：新增通用导航适配器。** 以下代码可直接保存为 `src/platform/mbase-navigation.ts`：

```ts
import type { RouteLocationNormalizedLoaded, Router } from 'vue-router'
import {
  isMbaseAppWebView,
  postMbaseMessage,
  waitForMbaseAppBridge,
} from '@robot-h5/core/bridge'

const SOURCE = 'mbase-navigation'
const PROTOCOL = 1
const COMMAND_EVENT = 'mbase:navigation-command'

// core 同时识别 URL 参数和 window.__MBASE_BRIDGE_HOST__，应在登录逻辑清理 URL 前初始化。
export const isMbaseAppHost = isMbaseAppWebView()

let sequence = 0
let latestRoute: RouteLocationNormalizedLoaded | undefined
let pendingAckRequestId: string | undefined
let queuedState: Record<string, unknown> | undefined
let flushing = false

const isRootRoute = (route: RouteLocationNormalizedLoaded) =>
  route.meta.mbaseRoot === true

const flush = async () => {
  if (flushing) return
  flushing = true
  let sent = false
  try {
    await waitForMbaseAppBridge()
    while (queuedState) {
      const latest = queuedState
      queuedState = undefined
      await postMbaseMessage(latest)
      sent = true
    }
  } catch (error) {
    console.warn('[mbase-navigation] App/PDA 导航状态上报失败', error)
  } finally {
    flushing = false
    // 仅在发送期间又出现更新时继续；超时/失败不自旋，由就绪事件或下一次路由变化重试。
    if (sent && queuedState) void flush()
  }
}

const send = (state: Record<string, unknown>) => {
  queuedState = state // SDK 等待期间只保留最新路由状态
  void flush()
}

const report = (
  route: RouteLocationNormalizedLoaded,
  ackRequestId?: string
) => {
  const title = String(route.meta.title || document.title || '应用').trim()
  send({
    source: SOURCE,
    type: 'navigation:state',
    protocol: PROTOCOL,
    title,
    canGoBack: !isRootRoute(route),
    seq: ++sequence,
    ...(ackRequestId ? { ackRequestId } : {}),
  })
}

const isBackCommand = (
  value: unknown
): value is { id: string; type: 'navigation:back' } => {
  if (!value || typeof value !== 'object') return false
  const command = value as Record<string, unknown>
  return (
    command.source === SOURCE &&
    command.type === 'navigation:back' &&
    command.protocol === PROTOCOL &&
    typeof command.id === 'string' &&
    /^[A-Za-z0-9:_-]{1,100}$/.test(command.id)
  )
}

export const installMbaseNavigation = (router: Router) => {
  if (!isMbaseAppHost) return

  const retryFlush = () => void flush()
  document.addEventListener('UniAppJSBridgeReady', retryFlush)
  document.addEventListener('plusready', retryFlush)

  router.afterEach((to, _from, failure) => {
    if (failure) return
    latestRoute = to
    const ackRequestId = pendingAckRequestId
    pendingAckRequestId = undefined
    report(to, ackRequestId)
  })

  window.addEventListener(COMMAND_EVENT, rawEvent => {
    const command = (rawEvent as CustomEvent).detail
    if (!isBackCommand(command) || !latestRoute) return

    if (isRootRoute(latestRoute)) {
      // 状态极短暂不同步时不误退出，也要确认指令让基座解除锁定。
      report(latestRoute, command.id)
      return
    }

    pendingAckRequestId = command.id
    router.back()
  })
}
```

**第三步：在路由安装时启用，并隐藏嵌入态子头部。**

```ts
// router/routes.ts：所有“回到门户”的业务根页必须显式标记。
const homeRoute = {
  path: '/home',
  name: 'Home',
  component: () => import('@/views/home/index.vue'),
  meta: { title: '首页', mbaseRoot: true },
}

// main.ts：在 app.mount 前安装一次。
import { installMbaseNavigation } from '@/platform/mbase-navigation'
installMbaseNavigation(router)
```

```vue
<template>
  <!-- App/PDA 场景下隐藏整个子应用头部，包括占位。 -->
  <VanNavBar
    v-if="!isMbaseAppHost"
    title="首页"
  />
</template>

<script setup lang="ts">
  import { isMbaseAppHost } from '@/platform/mbase-navigation'
</script>
```

</details>

接入约束：

- 每个路由都配置准确的 `meta.title`；不要只把标题写死在页面的 `C_NavBar title` 属性中。
- 首页、工作台、底部 Tab 根页等无法再退回子页面的路由配置 `meta.mbaseRoot: true`；详情、编辑、扫描等二级页不要配置。
- 子应用头部右侧如果有保存、筛选等业务按钮，不能随 `C_NavBar` 一起隐藏；应迁移到页面内容区或独立业务工具栏。
- 不要用 `window.history.length` 判断根页，它会混入登录跳转、重定向和 WebView 自身历史。
- 不要在子应用里直接调用 `plus.webview` 或关闭容器；返回统一由上述协议处理。

协议字段：

| 方向              | 消息/事件                                      | 必填字段                                                  |
| ----------------- | ---------------------------------------------- | --------------------------------------------------------- |
| 子应用 → 基座     | `uni.postMessage` / `navigation:state`         | `source`、`protocol: 1`、`title`、`canGoBack`、递增 `seq` |
| 基座 → 子应用     | `mbase:navigation-command` / `navigation:back` | `source`、`protocol: 1`、唯一 `id`                        |
| 子应用 → 基座确认 | 下一条 `navigation:state`                      | `ackRequestId` 等于返回指令 `id`                          |

兼容规则：只有基座收到一条合法 `navigation:state` 后才启用新协议；未接入的存量子应用继续使用原生 WebView 历史返回，原有拍照、上传、扫码、免登均不受影响。

**Robot_H5 v1.7.1+ 默认行为：** `src/platform/mbase/` 已完成宿主固化、SDK 就绪等待、
路由双向标题同步、换号时旧身份清理、根页返回保护及稳定错误信息；`C_NavBar` 只在确认被 mbase 托管时隐藏。
因此新项目不得再引入 `window.android/window.webkit/plus.webview` 等旧返回代码，也不要只在
导航组件 `mounted` 时上报标题。

验收至少覆盖：

1. App/PDA 打开根页只有一个头部，标题正确；浏览器独立打开仍显示子应用头部。
2. 根页 → 二级页 → 三级页，标题依次变化且始终只有一个返回按钮。
3. 连续点击原生返回，先逐级返回。到根页后，工作台进入的回工作台，消息进入的回消息中心原分类和状态。
4. 快速连点返回不会跳两级；子应用未确认时基座会锁住重复指令并提示重试。
5. 未接入协议的旧子应用仍可按原方式返回。

<a id="43-必须处理的页面边界"></a>

### 必须处理的页面边界

<a id="⑦-权限与异常页面协同避免子应用空白"></a>

#### 权限与异常页面协同（避免子应用空白）

子应用的菜单、按钮和业务数据权限由各自后端控制。基座可以确认子应用 URL 是否可信、网络是否可达、主文档是否加载成功，但跨域后**不能读取子应用 DOM，也不能把“页面空白”可靠地猜成无权限**。

因此采用两层协同：

1. **子应用是第一责任层**：入口必须渲染 `loading / ready / access-denied / unavailable` 四态页面，任何初始化分支都不能只 `return` 留下空节点。
2. **基座是统一兜底层**：子应用上报标准页面状态后，H5/钉钉和 App/PDA 显示统一说明、重新校验和返回工作台；微信原生 `web-view` 使用模态提示辅助兜底。

普通业务页可以独立处理页面状态。接入审批只读内嵌时，业务数据和权限就绪后必须上报 `ready`，否则容器会继续等待并提示重试。

**必须区分以下结果：**

| 场景                       | 子应用页面状态     | 是否上报基座                |
| -------------------------- | ------------------ | --------------------------- |
| 初始化尚未完成             | `loading`          | 否                          |
| 有权限且路由挂载完成       | `ready`            | 可选，建议上报              |
| HTTP 403 / 当前公司无菜单  | `access-denied`    | 是                          |
| 初始化接口异常、配置不可用 | `unavailable`      | 是                          |
| HTTP 401                   | 原页面保持加载提示 | 上报既有 `action: 'logout'` |
| 正常接口返回空数组         | 业务空状态         | 否，不能误判为无权限        |

标准消息：

```ts
interface PortalPageStateMessage {
  source: 'mbase-subapp'
  type: 'page:state'
  protocol: 1
  status: 'ready' | 'access-denied' | 'unavailable'
  title?: string // 最长 100 字符
  message?: string // 最长 300 字符；只给用户可理解的说明
  code?: string // 最长 64 字符；稳定错误编号，不含敏感数据
}
```

将上报放在子应用平台层。App/PDA 首次发送前按[宿主 SDK 配置](#app-pda-双向返回导航-单头部规则适用于所有宿主)等待通信就绪。H5/钉钉使用当前环境配置的门户精确来源。

```ts
type PortalPageState = Omit<
  PortalPageStateMessage,
  'source' | 'type' | 'protocol'
>

// 在路由或登录逻辑清理入口参数前读取一次。
const portalEntry = new URLSearchParams(window.location.search)

export function reportPortalPageState(state: PortalPageState): void {
  if (portalEntry.get('from') !== 'portal') return
  const message: PortalPageStateMessage = {
    source: 'mbase-subapp',
    type: 'page:state',
    protocol: 1,
    ...state,
  }
  // App/PDA WebView
  if (portalEntry.get('mbase_host') === 'app') {
    ;(window as any).uni?.postMessage?.({ data: message })
    return
  }

  // 钉钉/普通 H5 iframe
  if (window.parent !== window) {
    const portalOrigin = new URL(import.meta.env.VITE_MBASE_ORIGIN).origin
    window.parent.postMessage(message, portalOrigin)
    return
  }

  // 微信小程序 WebView。消息可能在返回/销毁等时机才送达，不能替代本地状态页。
  ;(window as any).wx?.miniProgram?.postMessage?.({ data: message })
}
```

入口初始化示例。将路由解析出的站内目标传给 `bootstrap`。业务深链接校验目标、菜单及单据权限，工作台入口选择首个有权限的页面。使用[会话初始化](#portal-session-bootstrap)中的公司同步规则。

```ts
async function bootstrap(requestedRoute?: string) {
  renderLoadingPage()
  try {
    await syncLatestPortalToken() // 当前 URL Token 始终覆盖本地旧值
    await syncPortalCompany()
    await loadCurrentUser()
    const menus = await loadMenusAndPermissions()

    const target = requestedRoute || resolveFirstAccessibleRoute(menus)
    if (!target || !canAccessRoute(target, menus)) {
      renderAccessDeniedPage({
        message: '当前公司下暂无该页面的访问权限',
        onRetry: () => bootstrap(requestedRoute),
        onBack: backToPortal,
      })
      reportPortalPageState({
        status: 'access-denied',
        title: '暂无访问权限',
        message: '当前公司下暂无该页面的访问权限，请联系业务管理员',
        code: target ? 'ROUTE_ACCESS_DENIED' : 'NO_MENU',
      })
      return
    }

    await router.replace(target)
    renderApplication()
    reportPortalPageState({
      status: 'ready',
      title: String(router.currentRoute.value.meta.title || ''),
    })
  } catch (error: any) {
    const status = Number(
      error?.response?.status ?? error?.status ?? error?.code
    )
    if (status === 401) {
      if (portalEntry.get('from') === 'portal') {
        renderSessionExpiredPage({ onBack: backToPortal })
        reportPortalLogout() // 通过当前宿主发送 action: 'logout'
      } else {
        openLocalLoginPage()
      }
      return
    }
    if (status === 403) {
      renderAccessDeniedPage({
        onRetry: () => bootstrap(requestedRoute),
        onBack: backToPortal,
      })
      reportPortalPageState({
        status: 'access-denied',
        title: '暂无访问权限',
        message: '当前账号暂无该应用或页面权限',
        code: 'HTTP_403',
      })
      return
    }

    renderUnavailablePage({
      onRetry: () => bootstrap(requestedRoute),
      onBack: backToPortal,
    })
    reportPortalPageState({
      status: 'unavailable',
      title: '应用暂不可用',
      message: '应用初始化失败，请稍后重试',
      code: 'BOOTSTRAP_FAILED',
    })
  }
}
```

页面和上报约束：

- 必须先渲染子应用本地状态页，再上报基座；不能依赖 postMessage 替自己展示页面。
- 用户提示不得包含 Token、完整带参 URL、接口响应体、堆栈或个人敏感信息。
- `code` 使用稳定枚举供排障，例如 `NO_MENU`、`HTTP_403`、`BOOTSTRAP_FAILED`。
- 不要把权限接口超时误报成“无权限”，应进入 `unavailable` 并提供重试。
- “重新校验权限”必须重新拉取用户、公司、菜单和按钮权限，不能只刷新当前空白路由。
- 独立访问子应用时也必须显示自己的状态页；基座兜底只在门户宿主中生效。

分端最终效果：

| 宿主           | 子应用本地页面 | 基座收到上报后的增强                                        |
| -------------- | -------------- | ----------------------------------------------------------- |
| 钉钉/普通 H5   | 必须           | 覆盖为统一权限/不可用说明，可重新校验或返回工作台           |
| App/PDA        | 必须           | 原生容器显示统一说明，不再停留在无内容 WebView              |
| 微信小程序     | 必须           | 在消息实际送达时显示模态提示；原生 WebView 限制下不承诺即时 |
| 浏览器独立访问 | 必须           | 无基座增强，由子应用自己完整处理                            |

验收至少覆盖：有权限、无菜单、按钮无权限、HTTP 403、HTTP 401、接口超时、服务 500、公司切换后权限变化、独立访问及三个门户宿主。所有失败场景都应有可理解文案和可执行动作，不允许白屏、无限 loading 或跳转循环。

<a id="messages"></a>

## 4. 消息与审批接入

首次接入按这四步走。

1. **选场景。** [按下表](#message-routing)确定是纯通知、业务待办、平台审批，还是泛微流程。平台维护模板编码、消息类型、业务分类和投递端，业务后端指定接收人。
2. **配地址。** 业务跳转要提供同环境可直达、可刷新的移动路由。普通消息由发送方填 `showUrl`，审批里的业务页由流程发起方填 `mobileBusinessUrl`。平台审批由流程服务生成审批入口。
3. **验收站内。** 用目标账号与公司查 `listMy?searchPc=false` 的实际记录，再从消息中心点开。普通待办办结后核对 `handled`。详见[列表与接口](#message-api)和[发送与回写](#message-publish)。
4. **按需接钉钉。** 在可点击消息的点击地址配置 [`relay.html` 中转链接](#钉钉消息单点跳转)，验收首次进入以及关闭业务页后所在的分类和页签。

<a id="message-routing"></a>

### 4.1 消息类型、配置字段和点击结果

| 场景 | 谁配置、填什么 | 点击结果 |
| --- | --- | --- |
| 纯通知，例如环保环境质量报警 | 发送方使用 `type=1`、非 `FLOW_*` 模板，提供 `title/content`，`showUrl` 留空 | 基座打开正文弹窗，展示后同步已读 |
| 有页面的普通通知 | 发送方使用 `type=1`，`showUrl` 填已注册的移动业务路由 | 基座打开子应用，导航成功后标读 |
| 普通业务待办，例如环保隐患排查 | 发送方使用 `type=2`，`showUrl=/mbase/hb/ep/hazard/rectification`。接口回写沿用发送时的 `relativeId/relativeType` | 基座打开任务页面，业务办结后回写已办。缺地址会提示配置错误 |
| 平台审批待办，例如 `FLOW_COMMENTS` | 流程服务生成 `showUrl=flowHandle?id=<流程实例ID>&commentId=<待办ID>`。站内点击优先用记录的 `relativeId` 作为待办 ID | 进入基座审批办理页，后端校验当前节点权限 |
| 平台审批结果，例如 `FLOW_OTHERS_PASS`、`FLOW_END` | 流程服务生成 `showUrl=flowViewer?id=<流程实例ID>` | 进入基座只读审批详情 |
| 泛微流程消息 | 泛微发送方用 `resourceType=1001` 和 `showUrl=/sp/workflow/flowpage/view/<流程页面ID>`，兼容历史来源 `fanwei-oa` | 基座用同环境 `/weaver/` 免登，打开原流程 |
| 审批详情中的「业务页面」入口 | 业务后端在发起流程请求填 `mobileBusinessUrl=/mbase/sb/purchaseRequest?id=<业务单据ID>`，审批响应返回 `flowInstance.mobileBusinessUrl` | 打开完整业务表单。H5/钉钉可选内嵌只读 |

平台模板编码 `FLOW_*` 优先判定流程。普通消息的 `type=1/2` 分别对应通知和待办，`resourceType` 对应分类。钉钉中转参数 `messageType` 用于选返回页签。PC 发送地址放 `pcShowUrl`，双端联调时分别核对实际列表响应。

**移动业务路径。** 写 `/mbase/<应用前缀>/<已发布的移动路由>?<业务参数>`，或当前环境门户域名下的完整 HTTP(S) 地址。用路由表公开的 `path`，例如 `/mbase/sb/purchaseRequest`。`src/views/.../purchaseRequest.vue` 是源码文件路径。详情参数由子应用读取，消息记录的 `relativeId` 只用于消息关联，详情 URL 的业务 ID 由发送方或流程发起方按该页面契约填写。

**独立子域名。** 对用户保持门户的同源 URL，由网关把注册前缀反向代理到子应用站点。History 路由直达、刷新时回退到该子应用自己的 `index.html`，构建资源路径和 Router base 对齐公开前缀。子应用使用基座注入的会话与公司上下文，并在服务端校验权限。验收时既看 HTTP 状态，也看实际返回的 HTML 引用的是哪个应用的脚本。参照[设备请购与网关实测](./message-center#message-route-history)。

<a id="weaver-message"></a>

#### 泛微流程消息

泛微发送方在 `showUrl` 提供 `/sp/workflow/flowpage/view/<流程页面ID>`，也可使用已有 `/weaver` 前缀的路径或当前环境的完整 HTTPS 地址。基座点击后向 OAMS 申请一次性凭证，再打开同环境的 `/weaver/papi/open/singleSignon`。

以 SIT 的 `showUrl=/sp/workflow/flowpage/view/1336417063274995718` 为例，免登入口域名为 `https://mobile-sit.example.com`，参数为 `singleToken`、`oauthType=singlesign` 和 `redirect_uri`。目标参数解码后应为 `/weaver/sp/workflow/flowpage/view/1336417063274995718`。基座对参数值做一层编码，保留业务路径的查询串和锚点。凭证由点击时的 OAMS 接口返回，发送方只维护业务路径。

浏览器和钉钉用「泛微流程」覆盖层展示，门户 App 打开独立原生页面。关闭后回到原消息列表，保留当前筛选和搜索条件，并刷新列表。从顶部轻提醒进入且没有列表页面时，关闭后进入该消息对应的页签。内嵌加载失败时，可重试或用浏览器打开。微信小程序提示改用钉钉或门户 App。

列表可见性按平台的移动投递规则。进入泛微后由业务服务按现有集成回写办理状态。一次性凭证只通过内存交给容器，App 路由仅传入口序号和返回页签。

<a id="message-api"></a>

### 4.2 列表、搜索与状态接口

抓包时按[消息中心接口清单](#message-api-catalog)核对列表、搜索、计数和标读。

例如，当前列表选「通用业务 · 待办」，关键词搜「隐患」时，以部署字典中该分类为 `1` 举例：

```http
GET /oams/oaMessage/listMy?type=2&handled=0&resourceType=1&title=%E9%9A%90%E6%82%A3&current=1&size=15&total=0&searchPc=false
```

「全部消息」搜索默认省略 `resourceType`，用同一 `title` 按四个状态分别查第一页、各自翻页。选中状态只展示该组，状态数来自各自列表响应的 `total`，分类角标在全局搜索时隐藏。从站内点击详情返回时保留搜索条件；外部通知新进入时清除旧条件。标准流程消息的标题可在列表提取业务名称和单号，搜索仍使用原始 `title` 查询。

<a id="message-publish"></a>

### 4.3 消息发送与钉钉直达

1. 在平台配置模板、接收人、消息类型、分类和投递端。存量模板中的 `pc` 站内终端按原约定维护；新增或改造时，与平台确认移动端投递规则，用 `searchPc=false` 实测可见性。钉钉通道和账号映射单独配置并验收。
2. 业务后端沿用已有 OAMS SDK 发送。由平台生成稳定消息 `id`；业务维护正确的关联记录和接收人。可选的 `appCode` 仅在服务端已支持返回时使用，值取基座注册应用 ID；缺省时基座也可从受信的 `showUrl` 识别应用。
3. 在目标环境先查 `listMy` 的真实返回，核对 `tempNo/type/resourceType/showUrl` 以及读、办状态。发送端分别设置移动与 PC 地址，再核对两端是否返回各自可用的 `showUrl`。
4. 办理、撤销或转办成功后，由业务/平台服务更新关联消息状态和接收人，重新查询待办、已办并在已配置钉钉待办的场景核验钉钉同步。

业务后端按[消息发送与状态回写接口](#oams-business-apis)调用。办结、撤销和转办使用发送时的关联键。

#### 普通业务消息：在发送消息时设置 showUrl

例如环保「隐患排查任务」在已有 OAMS Builder 调用中设置下列字段。方法、枚举和其余必填值以项目现有 SDK 为准。

```java
messageServiceUtil.send(new OaMessageBuilder()
    .setTempNo("EP_DANGER_CHECK_TASK")
    .setRelativeType(relativeType)
    .setRelativeId(businessId)
    .setContentMap(contentMap)
    .setUserNo(userNo)
    .setShowUrl("/mbase/hb/ep/hazard/rectification")
    .setPcShowUrl(pcShowUrl));
```

环保既有地址参考包括隐患排查/抄送 `/mbase/hb/ep/hazard/rectification`、自行监测整改 `/mbase/hb/envMonitor/rectification`、审核流转 `/mbase/hb/ep/waste/vendor`。业务方以自己的真实部署路由验证。

纯通知可参考下列**列表返回记录**，实际发送入参由平台 SDK 定义：

```json
{
  "id": "平台生成的消息ID",
  "tempNo": "EP_QUALITY_ALARM_PLUS",
  "type": "1",
  "hasRead": false,
  "resourceType": "1",
  "title": "环保监测点位报警推送",
  "content": "监测点位报警推送\n监测点位名称：退火炉\n监测因子：颗粒物\n请及时查看。",
  "showUrl": null
}
```

通知正文采用纯文本。推荐字段各占一行，普通段落保留原顺序，发布时间独立展示；`EP_QUALITY_ALARM_PLUS` 兼容已知报警字段同一行的历史格式。无地址的普通通知按纯通知展示，模板漏填与有意留空需由业务根据预期入口判断。长正文可独立滑动并完整复制，切换通知从顶部开始。

<a id="钉钉消息单点跳转"></a>

#### 钉钉点击与处理后的返回位置

| 场景             | 新链接使用 `https://{VITE_DOMAIN}/mbase/relay.html`，参数示例                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 普通业务待办     | `?redirect_url=<编码后的子应用完整URL>&resourceType=1&messageType=2`                                                                       |
| 有页面的普通通知 | `?redirect_url=<编码后的子应用完整URL>&resourceType=1&messageType=1`                                                                       |
| 纯通知           | `?target=message&resourceType=1&messageType=1`，先进入列表，用户点击该条后打开正文                                                         |
| 平台审批待办     | `?target=flow&provider=platform&templateCode=FLOW_COMMENTS&id=<实例ID>&commentId=<待办ID>&messageId=<消息ID>&resourceType=2&messageType=2` |

把生成的链接填入钉钉卡片的点击地址字段，例如 `link` 消息的 `msg.link.messageUrl`。以下是两个可用于联调的 SIT 中转示例，分别打开「通用业务 → 未读」和环保任务页面。

```text
https://mobile-sit.example.com/mbase/relay.html?target=message&resourceType=1&messageType=1
https://mobile-sit.example.com/mbase/relay.html?redirect_url=https%3A%2F%2Fmobile-sit.example.com%2Fmbase%2Fhb%2Fep%2Fhazard%2Frectification&resourceType=1&messageType=2
```

中转页的 `redirect_url` 编码的是业务完整地址。`resourceType`、`messageType`、可选的 `messageStatus` 放在中转页查询参数里。如果渠道还需要包钉钉 `openapp`，它的 `redirect_url` 再编码整个中转链接。分类使用部署字典 `strKey`，流程领域使用 `businessType`。审批实参、完整外层链接及编码检查见[钉钉消息案例](./message-center#message-dingtalk-entry)。

- `messageStatus` 合法且适用于当前消息类型时，使用指定状态。`messageType=1` 允许 `unread/read`，`messageType=2` 允许 `todo/done`。未提供有效 `messageType` 时，四种合法状态均可指定。
- 缺少有效状态时，按消息类型选默认页签。通知默认「未读」，待办默认「待办」。
- 普通旧链接缺分类时使用「全部」，缺少有效类型和状态时使用「未读」。旧 FLOW 链接没传分类时使用审批分类 `2`。未传有效类型和状态时，`FLOW_COMMENTS/FLOW_REFUSE` 回「待办」，其它 FLOW 模板回「未读」。分类不在当前字典时使用「全部」。

中转页校验同源、HTTP(S) 和 `APP_PATHS`，基座免登并加载公司后，先建立对应消息列表，再打开审批或业务页面。门户返回/容器关闭回到对应分类和状态并刷新；钉钉原生关闭微应用由宿主管理。从站内列表打开时保留原筛选。外部纯通知按消息 ID 直接阅读仍需平台提供按 ID 查询能力。应用首次使用钉钉直达时，请门户维护方确认该业务路径已放行。新链接使用 `/mbase/relay.html`。

存量 `businessType=101` 的钉钉审批待办、驳回本人待处理沿用安全域入口；其他历史非 `FLOW_COMMENTS` 链接在缺流程参数时继续使用既有 `returnUrl`。它是链接生成方透传的编码业务地址，需要走原有校验。迁移存量入口应按原协议验证后切换。站内 `FLOW_*` 按上方流程表分流。

<details>
<summary>存量适配参考 · nacos 管理钉钉工作台深链基址</summary>

安全学习考试任务的现有做法在 nacos 的 `mobileUrl` 按环境维护钉钉深链基址。其中 `corpid`、`app_id`、门户域名匹配当前环境，外层 `redirect_url` 编码整个 `relay.html` URL，内层 `redirect_url` 编码子应用完整地址。

```text
dingtalk://dingtalkclient/action/openapp
  ?corpid=<企业corpid>&container_type=work_platform&app_id=<应用app_id>
  &redirect_type=jump
  &redirect_url=<编码后的 https://环境域名/mbase/relay.html?redirect_url=<编码后的子应用基址>>
```

存量发送封装以 `AQ_EDUCATION_TRAIN_TASK` 为模板，向预编码基址追加编码后的路由：

```java
String taskShowUrl = msConfig.getMobileUrl()
    + URLEncoder.encode("/message?tab=todo", StandardCharsets.UTF_8.toString());
```

发送时沿用现有模板内容、关联 ID 和接收人参数，经 `setUserNos(userNos)` 批量发送，`setPcShowUrl` 单独保存 PC 地址。完整深链供钉钉卡片打开。站内 `listMy` 返回的普通消息 `showUrl` 仍须是基座能匹配的移动地址，联调时分别核查平台映射及钉钉实际下发链接的编码层级。

</details>

<a id="approval-integration"></a>
<a id="审批摘要完整详情与作废闭环v37"></a>

### 4.4 审批参数、业务详情和办结

| 审批场景                                                      | 入口与请求                                                                                                                                                                                                            |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 本人待办 `FLOW_COMMENTS`、需本人处理的 `FLOW_REFUSE`          | 默认办理。站内示例 `/flowHandle?id=<实例ID>&commentId=<待办ID>`；`GET /flow/flowComment/getFlowCommentInfo?id=<实例ID>&commentId=<待办ID>`。核对 `relativeId`、接收人和节点                                           |
| 结果通知 `FLOW_OTHERS_PASS`、`FLOW_OTHERS_REFUSE`、`FLOW_END` | 固定只读，即使历史链接误填办理模式。站内示例 `/flowViewer?id=<实例ID>`；`GET /flow/flowComment/getFlowInfo?instanceId=<实例ID>`                                                                                       |
| 其他 `FLOW_*`                                                 | 钉钉流程链接优先使用显式 `flowMode`，否则看 `showUrl` 的入口路径。站内消息按 `showUrl` 入口路径判断，没有匹配的入口模式时走查看                                                                                       |
| 历史版本                                                      | `GET /flow/personalFlow/getFlowHandleHistory?id=<实例ID>&version=<版本>`；无历史版本时隐藏「历史驳回」                                                                                                                |
| 通过、驳回、重新发起                                          | `PUT /flow/flowComment/approve`（通过/重提）、`PUT /flow/flowComment/refuse`（驳回）。请求体含 `id`（待办 ID）、`comment`、`marks: []`、`carbonCopyPersons: []`，由服务端校验节点权限                                 |
| 作废                                                          | `DELETE /flow/flowInstance/drop?flowId=<实例ID>`。发起人且允许作废状态才显示，服务端 `canDrop=false` 可收紧；非发起人、未知状态、终态和泛微流程不可用。作废确认后查询实例、刷新消息列表与计数；状态刷新失败可重试查询 |

站内 `FLOW_*` 由基座按照平台入口生成审批参数。外部 `provider=weaver` 可标识已接入平台审批接口的流程来源，联调时须核实实例和待办是否可由平台接口查询。泛微直接投递的 `resourceType=1001` 流程消息走当前环境的泛微免登入口，由泛微页面处理。[泛微流程消息](#weaver-message)

#### 审批业务页面：在发起流程时设置 mobileBusinessUrl

业务后端在最终发往流程服务的发起请求写入移动地址。下面只展示相关字段，保留现有发起接口的其余参数。

```json
{
  "businessUrl": "<原PC业务页面地址>",
  "mobileBusinessUrl": "/mbase/sb/purchaseRequest?id=123456"
}
```

设备请购计划对应 `/mbase/sb/purchasePlan?id=123456`。这里的 `123456` 是业务单据 ID，设备路由须把它传给加载单据的组件。环保转运详情可用 `/mbase/hb/ep/waste/transfer-internal/detail?id=<业务ID>`，以子应用发布路由为准。具体错误写法见[设备请购案例](./message-center#message-route-device-example)。

使用新发起的实例按「最终请求 → 流程持久化 → 审批响应 `flowInstance.mobileBusinessUrl` → 页面打开」核对。历史流程需要由业务和平台确认补数；只凭空响应无法定位到发起端、存储或查询哪一步漏配。基座摘要已满足需求时可以不配置完整业务页。

**摘要与领域字典。** 「当前审批」展示发起节点、只读流程摘要与审批意见。节点内退回显示在当前审批，和跨版本的历史驳回分别展示。待办详情的 `paramAuthSet` 不会使摘要可编辑。需要准确翻译时，平台返回 `params[].displayValue` 或配置 `paramTemplate[].options`，基座优先取前者，再按原值精确匹配后者。例如：

```json
{
  "paramTemplate": [
    {
      "code": "jobLevel",
      "name": "作业级别",
      "options": [{ "value": "3", "label": "由业务确认的级别名称" }]
    }
  ],
  "params": [
    { "code": "jobLevel", "value": "3", "displayValue": "由业务确认的级别名称" }
  ]
}
```

已识别的字典/枚举字段缺释义时隐藏，已返回的中文和普通数字/日期继续显示。识别来源包括 `logicType.key=8`、明确类型名称、非空 `options` 及历史“作业级别、动火作业级别、吊装作业级别”模板字段（含繁体）。隐藏只影响摘要，原始值和流程提交不变。完整明细、附件与领域字典由子应用提供。

**可选的 H5/钉钉只读详情。** 完成下列适配后，在 `mobileBusinessUrl` 的查询串中只放一次 `portal_embed=approval-detail`。使用 Hash 路由时把该参数放在 `#` 前。配置有效时展示独立「详细信息」，只有一个审批 Tab 时收起切换栏。存量地址和 App/小程序仍用原业务页入口。

1. 使用已注册可信路径，允许门户来源 iframe 嵌入，并隐藏子应用自身重复头部及写操作。基座复用免登参数，添加 `portal_readonly=1`；服务端按账号、公司、流程与业务权限授权。
2. 完成登录、权限和数据加载后，使用现有 `mbase-subapp/page:state` v1 协议上报 `ready`；无权限用 `access-denied`，不可用用 `unavailable`。只接受当前 iframe 与匹配来源，15 秒未就绪可重试或打开业务页面。
3. 已注册托管环境的应用可继续请求公开环境数据。内嵌容器仅支持页面状态和公开环境协议。当前内嵌页的 `logout/user-logout` 事件只触发内嵌会话失效提示，重新加载后读取当前会话。
4. 子应用内部承载长内容滚动。可引入 `/mbase/sdk/portal-approval-detail.css`，仅在该路由给 `html` 设置 `data-portal-approval-detail="true"`，离开时移除，保留触摸、滚轮与键盘滚动。

```js
window.parent.postMessage(
  { source: 'mbase-subapp', type: 'page:state', protocol: 1, status: 'ready' },
  portalOrigin
)
```

作废与正常审批的 OAMS 待办办结由平台/业务同步。验收要查同一实例的业务终态、待办移除、已办查询和钉钉待办同步。审批动作成功后的读请求异常单独处理，刷新不重复提交作废或审批。

<a id="message-troubleshooting"></a>

### 4.5 现场排障

异常弹窗显示本次读取字段、具体原因、脱敏地址和下一步。「排查详情」可查看失败阶段与配置示例，「复制信息」用于转给配置方。复制消息 ID、模板、读取字段及脱敏诊断。地址中的用户信息、查询串与片段隐藏。截图仅能确认路径校验失败时，先看真实字段，再判断是漏前缀、前缀未注册，还是地址指向基座自身。

| 现象                                 | 先看什么                         | 如何定位                                                                                                                                                                                                                                               |
| ------------------------------------ | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PC 看得到，移动端没有                | `GET /oams/oaMessage/listMy`     | 确认账号、公司、投递端及 `searchPc=false` 筛选结果。对照 `type/hasRead/handled/resourceType`，必要时清除日期，用原标题跨分类搜索                                                                                                                       |
| 泛微流程打不开                       | `showUrl` 与泛微免登凭证请求     | 确认 `resourceType=1001`、当前环境和流程路径。先查 `POST /oams/fanweiOa/token`，再核对免登入口与解码后的 `redirect_uri` 都有 `/weaver`                                                                                                                 |
| 普通待办报缺移动地址                 | 响应 `showUrl`                   | 若返回里另有 `pcShowUrl` 或 `mobileBusinessUrl`，弹窗会指出这些字段，实际目标仍是 `showUrl`。由发送方和平台核对保存及下发的地址                                                                                                                        |
| 隐患排查任务报路径不匹配             | 响应 `showUrl` 与脱敏地址        | 核对是否为 `/mbase/hb/` 加上真实环保路由。只有 `/mbase` 或 `/mbase/` 时说明指向门户本身；出现未注册的 `/mbase/<应用>/` 路径时核对注册配置。若 `showUrl` 和 `pcShowUrl` 相同，检查是否误填了 PC 地址                                                    |
| 基座拒绝地址格式或来源               | 实际地址和当前环境               | 检查 `showUrl` 的值是否为字符串，是否为完整根路径或可信 HTTP(S) 地址。修正旧环境域名、工作台深链误入站内字段或裸子路由                                                                                                                                 |
| 深链打开 PC 门户或 Microsoft 登录页 | 网关实际响应与重定向链 | 检查是否回退到了 PC 门户的 `index.html`，或重定向到独立子域名。核对设备深链的 HTML 是否引用 `/mbase/sb/assets/...` |
| 已进入子应用，但显示「页面丢失」 | 子应用已发布的路由与审批响应 | 对照路由表的 `path` 修正地址。例如把 `/mbase/sb/flow/detail/Business/purchaseRequest.vue` 改为 `/mbase/sb/purchaseRequest`，保留业务 ID |
| 页面打开但单据为空或接口返回 403 | 页面参数、首个业务请求和权限 | 确认组件拿到了 URL 中的业务 ID，再检查当前会话、公司、单据权限及流程参与人只读权限 |
| 审批进不去或显示「无法查看审批信息」 | 流程参数、详情请求和错误码       | 核对实例/待办是否属于当前接收人及节点。待办需 `id/commentId`，结果通知按 `instanceId` 查看。HTTP 403、参数错配、网络、登录过期和其它平台业务错误分别排查。业务码 `5000` 单独出现时由平台结合日志判断。审批详情页也可复制实际接口、错误码和实例/待办 ID |
| 审批能打开，完整业务页缺失           | `flowInstance.mobileBusinessUrl` | 查最终发起请求、持久化和详情返回。需要内嵌时再查显式标识、响应头、只读展示和 `ready` 上报                                                                                                                                                              |
| 钉钉已送达，卡片无法点击 | 实际消息类型及点击字段 | 看是否仅在正文写了相对地址。可点击卡片使用 HTTPS 中转链接或钉钉微应用深链 |
| 钉钉点击只到工作台或返回错页签 | 真机卡片链接与当前环境的 `relay.html` | 解析两层 URL，核对企业/应用/域名。进列表用 `target=message`，不会把基座内部消息列表当子应用目标。检查分类、类型、状态与容器返回 |
| 办理成功仍在待办                     | 服务端回写                       | 查 `type=2` 记录的 `handled`、接收人和业务回调。基座打开、标读、关闭和刷新不会办理待办                                                                                                                                                                 |

<a id="统一消息提醒接入"></a>

### 4.6 提醒与联调验收

前台轻提醒覆盖普通通知、流程结果、抄送与待办。基座统一按 60/90/180 秒巡检，回到前台或恢复联网后补查一次。未读通知、未处理待办首次查询成功时各自建立基线。计数或其中一类查询失败，另一类成功查到的新消息仍可提醒。

应用订阅、全局开关和免打扰控制本机横幅。关闭横幅不影响消息记录和钉钉送达。积压消息合并为汇总，点击后进入消息中心。铃铛按分类和状态分组，点击后按消息 ID 定位。若状态已变化或当前页未加载该条消息，页面停在对应列表并提示。提醒每轮检查未读通知和未处理待办各前 5 条，置顶或积压可能影响覆盖，完整记录在消息列表中查看。

- [ ] 按「纯通知、有页面通知、普通待办、本人审批待办、结果消息」分别走通站内点击。验证长通知滚动、完整复制、失败重试和「待办」状态保持。
- [ ] 以真实接口验证移动投递、分类字典、四个状态、跨分类搜索、标读与服务端状态回写。非标地址弹窗核对字段、原因、修正位置与脱敏内容。
- [ ] 审批覆盖历史版本、节点内退回、发起与重提、多人审批意见、只读摘要、状态与权限错误、并发/重复动作、作废与回写；内嵌覆盖无权限、超时、会话失效及长内容。
- [ ] 钉钉 Android/iOS 真机验证冷启动和过期会话、消息卡片、子应用真实路由、返回刷新；确认已有工作台入口和存量安全域流程。
- [ ] 先打开门户建立基线，再投递新消息。验证同页收到不同 ID 连续提醒、相同 ID 去重、候选数量不变、积压汇总、回前台或网络恢复补查、切账号或公司。已读、已办及实际送达以平台记录为准。

平台管理员配置发送模板和推送通道时，参照[消息模板与推送端](./message-center#message-template-setup)。

<a id="media"></a>

## 5. 拍照、相册、临时图片与水印

| 使用场景                   | 从哪里开始                                                        |
| -------------------------- | ----------------------------------------------------------------- |
| 拍照或选相册后直接上传     | [加载媒体 SDK 并调用](#媒体最小调用)，业务后端提供 HTTPS 上传接口 |
| 钉钉新增页还没有业务 ID    | [临时图片](#媒体临时图片)，先暂存，单据保存成功后再关联           |
| 给拍摄或选取的图片加水印   | [按业务启用水印](#媒体水印)                                       |
| 大文件或弱网下需暂停、恢复 | [按宿主接入断点续传](#resumable)                                  |

### 推荐：使用跨端媒体 SDK

> Robot_H5 v1.7.1+ 的拍照、扫码、定位继续直接使用 `@robot-h5/core`；相册、无 ID 暂存、
> 断点续传等尚未封装成 Hook 的能力，可通过 `@robot-h5/core/bridge` 的
> `invokeMbaseCapability(api, payload)` 统一发送。页面交互和上传接口仍由业务实现。

需要“拍摄 / 从手机相册选择”的子应用统一接入基座媒体 SDK。子应用负责按钮、底部弹层、预览、删除和业务校验；基座负责识别运行环境并完成相机、相册和上传能力调用。

#### 接入约定

1. 新接入项目推荐在子应用 `index.html` 中加载基座脚本。生产部署与基座同源时固定使用 `/mbase/sdk/portal-media.js`。
2. 已经封装 `invokeBridge()` 的存量项目可以直接调用[底层桥能力表](#支持的能力列表)，不要求重复加载 SDK；**SDK 和项目自有桥接封装二选一**，不要让一次点击同时走两套调用。
3. 使用 SDK 且需要 TypeScript 类型提示时，将基座的 `public/sdk/portal-media.d.ts` 复制到子应用 `src/types/portal-media.d.ts`，并确保该目录被 `tsconfig.json` 包含。
4. 跨端直传时，`url` 必须传各环境可直接访问的**完整 HTTPS 上传地址**，不要把 `/api/files/upload` 一类相对路径作为跨端契约。
5. 业务上传接口必须支持 `POST multipart/form-data`，图片字段统一接收 `file`；`formData` 中的字段按普通表单字段接收。
6. 上传接口应返回 HTTP 2xx。建议返回 JSON，SDK 会把解析后的响应放在 `results[n].data`。
7. 不要在 `header` 中手动设置 `Content-Type: multipart/form-data`，浏览器或钉钉客户端需要自动生成 multipart boundary。
8. `max` 有效范围为 1～9，省略时默认为 1。当前多图上传采用整体成功/失败语义，首批接入建议使用 `max: 1`；如允许多选，业务后端应具备幂等或去重能力。
9. 钉钉 iframe 模式下，SDK 会从 `document.referrer` 推导基座来源。子应用不要配置 `Referrer-Policy: no-referrer`；如企业安全策略必须隐藏 referrer，应先联系平台维护人员调整桥接方案。

加载 SDK：

```html
<script src="/mbase/sdk/portal-media.js"></script>
```

> SDK 加载路径分两种情况：
>
> - **生产部署（与基座同源）**：直接用同源绝对路径 `/mbase/sdk/portal-media.js`，无需额外配置。
> - **子应用独立本地开发**：把 `/mbase/sdk/` 代理到对应环境的基座，或临时使用该环境的完整 HTTPS 地址，例如 `https://mobile-sit.example.com/mbase/sdk/portal-media.js`。

<a id="媒体最小调用"></a>

#### 最小调用

```ts
// 替换为子应用已有的登录态读取方法
const getAccessToken = () => sessionStorage.getItem('access_token') || ''
// 在子应用各环境文件中配置完整 HTTPS 地址
const mediaUploadUrl = import.meta.env.VITE_MEDIA_UPLOAD_URL
const token = getAccessToken()

// 拍摄一张，只选择、不上传
const result = await window.WLPortalMedia.chooseImage({
  source: 'camera',
  max: 1,
})

// 从相册选择一张并直接上传业务后端（推荐）
const uploaded = await window.WLPortalMedia.chooseImageAndUpload({
  source: 'album',
  max: 1,
  url: mediaUploadUrl, // 例如：https://业务域名/api/files/upload
  formData: { businessType: 'inspection' },
  header: token ? { Authorization: `Bearer ${token}` } : {},
})

console.log(uploaded.results)
```

<a id="媒体临时图片"></a>

#### 钉钉新增页无业务 ID

普通 `chooseImageAndUpload` 适用于已经取得 `businessId/relativeId` 的页面。如果业务允许用户在首次保存前拍照或选相册，应使用临时图片生命周期，不要伪造业务 ID，也不要尝试 `fetch` 钉钉虚拟路径：

```text
选择图片
  → chooseImagePersist(source)
  → 子应用只保存 pendingId 并显示占位缩略图
  → 保存业务主表取得真实 ID
  → uploadPendingPhotos(pendingIds + 真实 ID)
  → 成功后刷新正式附件列表
```

SDK 示例：

```ts
// 1. 新增页：拍照传 camera，相册传 album
const selected = await window.WLPortalMedia.chooseImagePersist({
  source: 'album',
  max: 1,
})
let pendingIds = selected.items.map(item => item.pendingId)

// 2. 用户删除某个临时项时主动释放，并从本地列表移除
async function removePending(pendingId: string) {
  await window.WLPortalMedia.releasePendingPhotos([pendingId])
  pendingIds = pendingIds.filter(id => id !== pendingId)
}

// 3. 主表保存成功并取得真实 ID 后上传剩余临时图片
async function uploadAfterSave(savedBusinessId: string) {
  if (!pendingIds.length) return []
  const result = await window.WLPortalMedia.uploadPendingPhotos({
    pendingIds,
    url: mediaUploadUrl,
    formData: {
      relativeType: 'inspection',
      relativeId: savedBusinessId,
    },
    header: token ? { Authorization: `Bearer ${token}` } : {},
  })
  return result.results
}
```

临时能力只适用于**钉钉 iframe**。普通 H5、微信 WebView 和 App WebView 已经能得到 `File`，新增页应由子应用在当前页面内暂存 `File`，保存后再上传。钉钉临时项还有以下边界：

- 基座只保存钉钉虚拟路径的内存引用，不保存图片字节和 Token，不会写入磁盘。
- 临时项按 `appId + origin + iframe 窗口` 隔离，子应用之间不能互相预览或上传。
- 默认有效期 30 分钟，单个页面最多暂存 20 张；刷新、重新进入或超时后应提示用户重新选择。
- `previewDataUri` 是可选兼容字段，当前可能不返回；子应用必须准备占位图，点击后调用 `previewPendingPhoto(pendingId)` 原生预览。
- 上传成功后基座短期保留结果用于幂等重试；多图部分失败时可使用原 `pendingIds` 重试，已成功项不会再次上传。
- 删除、取消表单时调用 `releasePendingPhotos`；上传过程中钉钉原生请求不能中止，业务后端仍需做附件幂等或去重。
- 历史接口 `takePhotoPersist({ max })` 继续可用，等价于 `chooseImagePersist({ source: 'camera', max })`；新代码统一使用 `chooseImagePersist`。

如果业务明确规定“没有 ID 时不允许选择附件”，可以继续采用“先保存草稿，再开放拍照/相册”的方式；临时能力不是每个页面必须接入，但基座契约已完整提供。

#### 完整 Vue 3 子应用示例

<details>
<summary>展开拍照、相册和上传页面示例</summary>

下面的组件演示业务页面自行提供“拍摄 / 从手机相册选择”交互，并统一把图片上传到业务后端。示例不依赖基座 UI 组件，可直接改造成现有上传组件的事件处理函数。

```vue
<template>
  <section class="image-upload">
    <button
      :disabled="uploading"
      @click="selectAndUpload('camera')"
    >
      拍摄
    </button>
    <button
      :disabled="uploading"
      @click="selectAndUpload('album')"
    >
      从手机相册选择
    </button>

    <p v-if="uploading">图片上传中...</p>
    <!-- prettier-ignore -->
    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <p v-if="serverResults.length">
      已上传 {{ serverResults.length }} 张图片
    </p>
  </section>
</template>

<script setup lang="ts">
  import { ref } from 'vue'

  type ImageSource = 'camera' | 'album'

  const uploading = ref(false)
  const errorMessage = ref('')
  const serverResults = ref<unknown[]>([])
  // 在子应用各环境文件中配置完整 HTTPS 地址。
  const mediaUploadUrl = import.meta.env.VITE_MEDIA_UPLOAD_URL

  /** 替换为子应用既有登录态读取方式。 */
  function getBusinessToken(): string {
    return sessionStorage.getItem('access_token') || ''
  }

  async function selectAndUpload(source: ImageSource) {
    if (!window.WLPortalMedia) {
      errorMessage.value = '媒体 SDK 未加载，请检查 /mbase/sdk/portal-media.js'
      return
    }

    uploading.value = true
    errorMessage.value = ''
    try {
      const token = getBusinessToken()
      const result = await window.WLPortalMedia.chooseImageAndUpload({
        source,
        max: 1,
        url: mediaUploadUrl,
        formData: {
          businessType: 'inspection',
          businessId: 'replace-with-real-id',
        },
        header: token ? { Authorization: `Bearer ${token}` } : {},
      })

      serverResults.value = result.results
      // 示例：表单真正提交时保存服务端返回的 fileId，而不是本地 path。
    } catch (cause) {
      const error = cause as Error & { code?: string }
      if (error.code === 'cancelled') return
      errorMessage.value = error.message || '图片处理失败，请重试'
    } finally {
      uploading.value = false
    }
  }
</script>
```

如果业务只需要选择后预览、不立即上传：

```ts
const selected = await window.WLPortalMedia.chooseImage({
  source: 'album',
  max: 3,
})

if (selected.mode === 'local') {
  // 普通 H5 / 微信 WebView / App WebView：File[] 可用于本页面预览。
  const previewUrls = selected.files.map(file => URL.createObjectURL(file))
  // 预览结束后执行 URL.revokeObjectURL(url) 释放内存。
} else {
  // 钉钉 iframe：path 是钉钉本地虚拟路径，不要使用 fetch 读取。
  const dingTalkPaths = selected.files.map(file => file.path)
}
```

</details>

#### 运行策略与返回结构

| 环境               | 执行方式                    | `chooseImage` 返回            |
| ------------------ | --------------------------- | ----------------------------- |
| 钉钉 iframe        | 自动调用下文 `mbase-bridge` | 钉钉本地虚拟文件信息          |
| 微信小程序 WebView | 子应用页面内标准文件选择器  | 当前页面可直接使用的 `File[]` |
| 普通浏览器 H5      | 子应用页面内标准文件选择器  | 当前页面可直接使用的 `File[]` |
| App WebView        | 子应用页面内标准文件选择器  | 当前页面可直接使用的 `File[]` |

媒体 API 的用途：

| API                     | 推荐场景                       | 关键返回值                                   |
| ----------------------- | ------------------------------ | -------------------------------------------- |
| `chooseImage`           | 已有 ID 前的本地预览或能力探测 | `mode/source/files`                          |
| `chooseImageAndUpload`  | 已有业务 ID，选择后立即持久化  | `mode/source/uploaded/results`               |
| `chooseImagePersist`    | 钉钉无业务 ID，短期暂存        | `mode/source/items[{ pendingId }]`           |
| `uploadPendingPhotos`   | 取得业务 ID 后上传临时项       | `mode/uploaded/results`                      |
| `previewPendingPhoto`   | 钉钉原生预览临时项             | `mode/previewed`                             |
| `releasePendingPhotos`  | 删除或取消临时项               | `mode/releasedIds/missingIds`                |
| `results[n].data`       | 读取业务服务端响应             | JSON 响应会被解析；非 JSON 响应保留为字符串  |
| `results[n].statusCode` | 判断单个文件上传状态           | HTTP 状态码                                  |
| `results[n].rawData`    | 排查原始响应                   | 原始响应文本，不建议直接作为业务数据长期保存 |

本地选择结果带 `mode: 'local'`，钉钉桥结果带 `mode: 'bridge'`。已有业务 ID 时使用 `chooseImageAndUpload`；钉钉新增页没有 ID 且确需先选图时使用 `chooseImagePersist → uploadPendingPhotos`。任何场景都不要在子应用 iframe 中 `fetch` 钉钉虚拟路径。

> **上传地址 `url` 的跨端约定（重要）**
>
> `chooseImageAndUpload` 在不同容器中的上传执行方不同：
>
> - **钉钉 iframe**：由基座调用钉钉原生上传能力；相对路径会基于基座 API 配置解析。
> - **普通 H5 / 微信小程序 WebView / App WebView**：由子应用页面调用浏览器 `fetch`；相对路径会基于子应用当前页面地址解析。
>
> 两端解析基准并不相同，因此当前集成契约要求子应用通过环境变量传入**完整 HTTPS 地址**，例如 `VITE_MEDIA_UPLOAD_URL=https://业务域名/api/files/upload`。不要依赖 `/api/files/upload` 等相对路径，也不要在业务代码里硬编码 SIT/UAT/PRD 域名。
>
> 完整地址还需满足以下条件：
>
> - 普通 H5、微信 WebView 或 App WebView 跨域上传时，业务后端必须允许子应用页面来源的 CORS 预检和请求头。
> - 钉钉原生上传使用的域名必须具备有效 HTTPS 证书，并按企业钉钉应用的实际管控要求加入安全域名或相关白名单。
> - 上传鉴权、文件大小、类型、扩展名和数据权限均由业务后端校验；前端校验只能改善体验，不能代替服务端校验。

#### 错误处理

| `error.code`          | 含义                                | 子应用处理建议                         |
| --------------------- | ----------------------------------- | -------------------------------------- |
| `cancelled`           | SDK 已识别到用户主动取消            | 静默结束，不提示“系统异常”             |
| `invalid_source`      | `source` 不是规定值                 | 修正调用参数                           |
| `invalid_url`         | 上传地址为空                        | 修正业务配置                           |
| `invalid_pending_id*` | 临时 ID 为空或数组非法              | 修正调用参数，不要传空值或重复值       |
| `pending_not_found`   | 临时项已过期、已释放或不属于本页    | 清理占位项并提示用户重新选择           |
| `pending_*_limit`     | 当前页面或基座临时项达到数量上限    | 先保存、上传或删除不需要的临时项       |
| `unsupported`         | 当前页面环境不支持文件选择          | 提示用户更换支持的客户端               |
| `unsupported_pending` | 在非钉钉 iframe 调用了临时能力      | 其它容器在子应用内暂存 `File`          |
| `bridge_timeout`      | 钉钉能力桥超时                      | 允许使用同一 `pendingIds` 重试         |
| `invoke_failed`       | 钉钉 JSAPI 或原生上传失败           | 展示可读错误，结合 `debugInfo` 排查    |
| `upload_failed`       | 普通 H5 等本地模式上传不是 HTTP 2xx | 展示上传失败，检查接口、鉴权和文件限制 |

> 普通 H5 等本地模式在浏览器触发文件选择器的 `change/cancel` 事件时会返回 `cancelled`；较老的内嵌 WebView 仍需真机验证取消回调。钉钉客户端的取消返回格式也可能随版本和平台不同，无法识别为取消时可能归入 `invoke_failed`。业务只能对明确的 `cancelled` 静默处理，不要把所有 `invoke_failed` 都当作用户取消。

兼容边界：

- SDK 不生成底部弹层、预览卡片或删除按钮，不污染子应用页面。
- 只有子应用主动加载并调用 SDK 时才运行，不修改已有上传组件。
- `source` 必须明确传 `camera` 或 `album`，不会默认弹出系统二选一。
- 钉钉会严格按 `source` 调用相机或相册；普通 H5、微信 WebView 和 App WebView 最终由浏览器及操作系统解释 `capture` 属性，具体系统界面可能不同。
- 钉钉端上传字段固定为 `file`；为保证跨端一致，不建议子应用修改 `fileName`。
- `header` 可传 `Authorization` 等业务请求头，但不要手动传 multipart `Content-Type`。
- 多图使用并行上传；任意一张失败时本次调用会整体抛错，已经被服务端接收的图片不会由 SDK 自动回滚。
- 图片类型、扩展名、大小、病毒扫描和业务权限必须由服务端再次校验，不能信任客户端参数。
- 原有 `takePhoto/takePhotoAndUpload` 继续可用且始终只拍照。

#### 存量上传组件接入注意事项

已有上传组件不需要为了接入相册能力重写原拍照流程。接入时只增加新的交互入口和能力调用，并遵守以下通用规则：

1. **接入方式二选一**：新项目推荐使用 `WLPortalMedia`；已有安全 `postMessage/invokeBridge` 封装的项目可直接调用同名能力。一次用户操作不能同时调用两套封装。
2. **必须明确图片来源**：`chooseImage`、`chooseImageAndUpload` 和 `chooseImagePersist` 都必须传 `source: 'camera' | 'album'`。相册按钮固定传 `album`，拍摄按钮固定传 `camera`。
3. **不要自行判断钉钉平台差异**：已有业务 ID 时，Android 和 iOS 统一调用 `chooseImageAndUpload`；基座内部负责选择正确的钉钉 `uploadFile` 实现。
4. **先判断是否已有业务 ID**：
   - 已有 ID：使用 `chooseImageAndUpload` 直接上传并刷新正式附件列表。
   - 无 ID 且业务允许先选附件：使用 `chooseImagePersist` 保存 `pendingId`，取得真实 ID 后调用 `uploadPendingPhotos`。
   - 无 ID 且业务不允许先选附件：先保存草稿，再开放拍照或相册入口。
5. **临时项不能当普通文件处理**：`pendingId` 不是文件路径，不能放入 `FormData`，也不能执行 `fetch`、`URL.createObjectURL` 或本地文件转换。
6. **临时预览必须有兜底**：`previewDataUri` 是可选字段。没有缩略图时展示业务占位图，点击后调用 `previewPendingPhoto`。
7. **删除和取消要释放**：用户删除临时项或取消整个表单时调用 `releasePendingPhotos`，同时从页面状态中移除对应 `pendingId`。
8. **错误处理使用标准错误码**：`cancelled` 静默结束；`pending_not_found` 清理过期占位并提示重新选择；其它错误展示可读信息并保留重试入口。
9. **并发状态必须复位**：拍照和相册可以共用一个互斥状态，但必须在 `finally` 中恢复，避免取消或失败后按钮永久不可用。
10. **上传结果统一回显**：上传成功后以业务附件查询接口为准刷新列表，不要同时把本地临时项和服务端正式附件重复加入页面。

常见接入问题：

| 问题                                 | 原因                                           | 处理方式                                               |
| ------------------------------------ | ---------------------------------------------- | ------------------------------------------------------ |
| 返回 `source 必须为 camera 或 album` | 调用 `chooseImage*` 时漏传 `source`            | 根据用户点击入口显式传 `camera` 或 `album`             |
| 返回 `unknown_api`                   | 基座版本过旧，或能力名称拼写错误               | 确认已部署包含该能力的基座版本，并核对能力表           |
| 返回 `pending_not_found`             | 临时项过期、已释放、页面已重建或跨页面使用     | 清理页面占位并提示重新选择，不复用旧 `pendingId`       |
| 相册上传后出现两条附件               | 原生直传成功后又进入了普通文件上传流程         | 直传成功只刷新服务端列表，不再调用本地文件上传         |
| iOS 与 Android 可选数量不同          | 业务代码在不同平台写死了不同 `max`             | 统一按剩余可上传数量传参，由基座处理平台差异           |
| 用户取消后仍提示“上传失败”           | 未识别 `cancelled`，或把所有异常统一显示       | 对 `cancelled` 静默处理，其它错误正常提示              |
| 无 ID 时上传接口缺少关联对象         | 选择后直接调用了正式上传接口                   | 改用临时生命周期，或先保存草稿取得真实业务 ID          |
| 页面刷新后临时图片无法继续使用       | 临时项只保存于当前基座运行实例，不能长期持久化 | 提示重新选择；需要跨刷新持久化时应另用业务草稿附件方案 |

<a id="媒体验收"></a>

#### 子应用验收清单

| 场景               | 验收要点                                                                |
| ------------------ | ----------------------------------------------------------------------- |
| 配置检查           | 各环境使用完整 HTTPS 上传地址；没有硬编码其他环境域名；相对路径不得上线 |
| 钉钉 Android 拍摄  | 只打开相机；上传成功；服务端收到 `file` 和业务表单字段                  |
| 钉钉 Android 相册  | 只打开相册；取消不产生附件记录；上传成功                                |
| 钉钉 iOS 拍摄/相册 | 两种来源分别可用；原生上传成功；服务端正确解析 multipart                |
| 微信小程序 WebView | 选择器可打开；取消和选中行为正常；选中后上传成功                        |
| 普通浏览器 H5      | 本地选择、预览和上传正常；跨域时 CORS 预检通过                          |
| 异常与安全         | 401、超限和非图片有明确提示；服务端拒绝非法文件；日志不输出完整 Token   |
| 多图（如启用）     | 部分上传失败时可安全重试，不产生重复附件；服务端具备幂等或去重能力      |
| 旧能力回归         | 未接入 SDK 的页面不受影响；`takePhoto/takePhotoAndUpload` 仍只拍照      |

钉钉侧必须分别使用 Android 和 iOS 真机验收，不能只用桌面浏览器或钉钉开发者工具代替。建议将钉钉 7.0.10 及以上作为原生 `uploadFile` 的验收基线（参见[钉钉官方 JSAPI Explorer](https://open.dingtalk.com/tools/explorer/jsapi?id=10281)）；若项目需要支持更低版本，应先完成对应版本真机测试，再确定兼容范围。

<a id="媒体水印"></a>

### 可选图片水印（拍照与相册）

正式业务水印采用服务端权威处理。子应用只维护开关并把标准策略加入现有 `formData`；基座继续沿用原拍照、相册、原生直传和无 ID 延迟上传链路，不读取或修改钉钉虚拟路径。

适用范围：

- 相机新拍照片。
- 从手机相册选择的历史照片。
- 系统中已经保存的原图（使用服务端独立衍生接口）。

无污染约定：

1. 未传策略或关闭水印时，不发送 `watermarkPolicy`，原上传请求与行为保持不变。
2. 开启时，`watermarkPolicy` 必须是 JSON **字符串**，不能直接传对象；钉钉和 App 原生上传会把普通表单值转换成字符串。
3. `required=true` 时服务端水印失败必须让上传失败，不能静默返回原图。
4. 服务端保存不可变原图并生成水印衍生图；所有重试都从原图处理，禁止双重水印。
5. 登录人、公司和上传时间由服务端生成。相册历史照片使用“上传时间/上传位置”，不得伪装成可信拍摄信息。

Robot_H5/Core 子应用推荐代码：

```ts
import { buildWatermarkFormData } from '@robot-h5/core'

type ImageSource = 'camera' | 'album'

async function selectAndUpload(source: ImageSource) {
  const formData = buildWatermarkFormData(
    { businessType: 'inspection', businessId },
    watermarkEnabled.value
      ? {
          enabled: true,
          required: true,
          templateId: 'inspection-photo-v1',
          source,
          clientCapturedAt: new Date(),
          location: currentLocation.value,
          context: { businessName: '气体检测' },
        }
      : { enabled: false }
  )

  return window.WLPortalMedia.chooseImageAndUpload({
    source,
    max: 1,
    url: import.meta.env.VITE_MEDIA_UPLOAD_URL,
    formData,
    header: getUploadHeaders(),
  })
}
```

未使用 Core 的存量子应用可以按同一协议手工设置：

```ts
const formData: Record<string, unknown> = { businessType, businessId }
if (watermarkEnabled) {
  formData.watermarkPolicy = JSON.stringify({
    enabled: true,
    required: true,
    templateId: 'inspection-photo-v1',
    source,
    clientCapturedAt: new Date().toISOString(),
    context: { businessName: '气体检测' },
  })
}
```

无业务 ID 时仍先调用 `chooseImagePersist`，取得真实 ID 后在 `uploadPendingPhotos.formData` 中加入同一策略。以实际上传时的开关为准，不把策略写入 `pendingId`。

客户端 `useWatermark` 只适用于已经取得真实 `File` 的本地预览或纯 H5 客户端处理。钉钉 `chooseImage/chooseImagePersist` 返回虚拟路径，禁止使用 `fetch` 或 Canvas 读取；跨端最终结果始终以服务端返回的水印附件为准。

服务端 multipart 字段、Spring Boot DTO/Controller/Service 参考、模板可信数据、系统既有图片衍生、幂等、错误码和验收矩阵见[图片水印能力与服务端接入](./watermark)。

水印专项验收至少包括：

| 场景         | 验收要点                                          |
| ------------ | ------------------------------------------------- |
| 水印关闭     | 后端收不到 `watermarkPolicy`；旧拍照/相册响应不变 |
| 拍照开启     | 钉钉 Android/iOS、App/PDA、H5 均返回服务端水印图  |
| 相册开启     | 历史照片可用；显示“上传”信息而非伪造拍摄信息      |
| 必须水印失败 | 页面阻止提交、展示明确错误并保留重试入口          |
| 重复上传     | 只生成一份衍生图，不出现双重水印或重复附件        |
| 系统历史图   | 服务端鉴权后生成衍生图，原图和历史记录保持不变    |

<a id="resumable"></a>

## 6. 断点续传

### 断点续传（断网排队）

断点续传是独立的可选链路，适合 PDA 现场大文件、弱网和频繁断网场景。它不会接管[媒体 SDK](#media)：

- 小图片、网络稳定：继续使用 `WLPortalMedia.chooseImageAndUpload`。
- 需要断网排队、恢复后从已确认偏移继续：显式使用续传能力。
- 没有接入续传的页面、`takePhoto*` 和 `chooseImage*` 行为完全不变。

#### 接入路径选择

| 子应用运行容器 | 接入方式                                     | 文件持久化位置               | 是否调用基座桥 |
| -------------- | -------------------------------------------- | ---------------------------- | -------------- |
| App WebView    | `resumable*` v1 原生桥能力                   | App 私有目录                 | 是             |
| 钉钉微应用     | `/mbase/sdk/portal-resumable-upload.js`      | 当前子应用 WebView IndexedDB | 否             |
| 普通 H5        | `/mbase/sdk/portal-resumable-upload.js`      | 当前站点 IndexedDB           | 否             |
| 微信小程序     | 本期不开放续传能力，继续使用现有普通上传链路 | —                            | —              |

子应用只接入与当前容器对应的一条链路，不要在 App 中同时启动 H5 SDK 和 App 桥任务。开始开发前必须先确认：

1. 业务后端已实现本节约定的四类续传接口，并在当前环境可访问。
2. `VITE_RESUMABLE_UPLOAD_ENDPOINT` 是当前环境的完整 HTTPS 地址，不得写死 SIT/UAT 地址。
3. App 上传地址与注册子应用同源；钉钉/H5 跨域时后端已放行 CORS 请求头和 `PUT`。
4. 业务明确 `metadata.businessType/businessId` 以及完成后要保存的正式附件 ID 字段。
5. 页面登录态恢复后才能启动历史任务，任何 Token 都不得持久化进任务数据。

#### 必须先具备的后端能力

续传不是前端单方面能力。假设环境变量为：

```text
VITE_RESUMABLE_UPLOAD_ENDPOINT=https://业务域名/api/resumable-upload
```

业务后端至少实现：

| 方法   | 路径                                       | 作用                                                  |
| ------ | ------------------------------------------ | ----------------------------------------------------- |
| `POST` | `/sessions`                                | 幂等创建会话，返回 `uploadId/chunkSize/uploadedBytes` |
| `GET`  | `/sessions/{uploadId}`                     | 返回服务端权威 `uploadedBytes/status/result`          |
| `PUT`  | `/sessions/{uploadId}/chunks/{chunkIndex}` | 按 `Content-Range` 幂等接收原始二进制分片             |
| `POST` | `/sessions/{uploadId}/complete`            | 幂等合并并返回正式附件对象                            |

服务端必须把 `clientRequestId` 和 `Idempotency-Key` 作为幂等依据；重复初始化、重复分片和重复完成不能生成重复附件。完整请求响应字段见[移动端断点续传能力设计与接入](./chunk-upload#三、服务端协议-必须实现)。

#### 钉钉 / 普通 H5

钉钉官方 `uploadFile` 是整文件上传，不提供分片偏移。真续传使用独立 SDK 的标准 `File/Blob`，文件保存在子应用 WebView 的 IndexedDB：

```html
<script src="/mbase/sdk/portal-resumable-upload.js"></script>
```

```ts
import type { PortalResumableUploadJob } from '@/types/portal-resumable-upload'

const getToken = () => sessionStorage.getItem('access_token') || ''
// 按子应用实际登录 Store 调整，必须返回稳定工号/用户 ID。
const getUserKey = () => sessionStorage.getItem('user_no') || ''
const belongsToCurrentCompany = (job: PortalResumableUploadJob) =>
  String(job.metadata.companyId || '') === String(companyStore.companyId)

// 登录态恢复后设置用户标识和请求头。联网自动恢复时也会调用 getHeaders。
window.WLPortalResumableUpload.configure({
  getUserKey,
  getHeaders: job => {
    const token = getToken()
    if (!belongsToCurrentCompany(job)) {
      throw Object.assign(new Error('请切回附件所属公司后恢复任务'), {
        code: 'waiting_auth',
      })
    }
    if (!token) {
      throw Object.assign(new Error('请恢复登录后继续上传'), {
        code: 'waiting_auth',
      })
    }
    return { Authorization: `Bearer ${token}` }
  },
  onEvent: job => {
    updateUploadProgress(job)
    if (
      belongsToCurrentCompany(job) &&
      job.status === 'completed' &&
      job.result != null
    ) {
      // 业务实现按原单据和正式附件 ID 去重，并处理关联接口失败。
      void attachCompletedJob(job).catch(showAttachmentLinkError)
    }
  },
})

// 页面重新进入时只恢复当前公司的未完成任务，保留用户主动暂停的任务。
const pending = await window.WLPortalResumableUpload.list()
for (const job of pending) {
  if (!belongsToCurrentCompany(job) || job.status === 'paused') continue
  if (job.status === 'completed') {
    // 补查上传完成但页面未保存的关联结果。
    if (job.result != null) await attachCompletedJob(job)
  } else {
    await window.WLPortalResumableUpload.resume(job.id)
  }
}

try {
  await window.WLPortalResumableUpload.chooseAndUpload({
    source: 'album',
    max: 1,
    endpoint: import.meta.env.VITE_RESUMABLE_UPLOAD_ENDPOINT,
    chunkSize: 2 * 1024 * 1024,
    metadata: {
      businessType: 'inspection',
      businessId: formId,
      companyId: companyStore.companyId,
    },
  })
} catch (cause) {
  const error = cause as Error & { code?: string }
  if (error.code !== 'cancelled') {
    showUploadError(error.code || 'upload_failed')
  }
}
```

查询、暂停、恢复和取消任务：

```ts
const currentJobs = await window.WLPortalResumableUpload.list()
const current = currentJobs.find(item => item.id === uploadJobId)
if (current) {
  console.log(current.status, current.progress, current.lastError)
}

// 分别绑定到子应用自己的“暂停 / 继续 / 取消”按钮，不要初始化时连续调用。
const pauseUpload = (jobId: string) =>
  window.WLPortalResumableUpload.pause(jobId)
const resumeUpload = (jobId: string) =>
  window.WLPortalResumableUpload.resume(jobId)
const cancelUpload = (jobId: string) =>
  window.WLPortalResumableUpload.cancel(jobId)
```

页面刷新或重新登录后，先执行 `configure({ getUserKey, getHeaders })`。单公司项目可用 `resumeAll()`；多公司项目按上述公司归属过滤，或继续使用已明确按公司隔离的任务范围。SDK 只列出当前 `userKey` 的任务；退出登录前可调用 `suspendCurrentUser()`，收到 `portal-logout` 后 SDK 也会暂停任务并清除内存鉴权。`chooseAndUpload/enqueue/resume` 可能正常返回 `offline / waiting_auth / failed`，业务应检查 `job.status` 和 `job.lastError`。

H5 示例由 `getHeaders(job)` 提供最新 Token。若选择显式传 `header`，任务内存里的请求头会优先使用，Token 更新后续传时须同步替换。

`userKey` 必须采用稳定且唯一的系统用户 ID、工号或账号，禁止使用昵称、手机号掩码、临时 token 或固定常量。SDK 可从标准 `portal_token` 自动识别常见用户字段，但业务仍应显式提供 `getUserKey`，避免非标准 token 导致历史任务无法恢复。旧版未绑定用户的任务会被安全隔离，不会自动归属给当前账号。

上传会话按用户隔离。跨公司业务在创建时记录原公司和业务单据，后端在续传、完成和关联附件时校验归属。App 返回的任务摘要没有 `metadata`，子应用保存任务 ID 与公司、单据的对应关系，再据此恢复。异步完成后按附件 ID 去重关联。

TypeScript 子应用将 `wl-mbase/public/sdk/portal-resumable-upload.d.ts` 复制到自己的 `src/types/portal-resumable-upload.d.ts`，并确保 `tsconfig` 会包含 `src/types`。页面按钮、底部操作菜单、进度条和取消确认仍由子应用实现。

#### App

App 使用基座原生桥，文件会复制到 App 私有目录，任务按 `userKey + appId + origin` 隔离。账号退出时任务转为 `waiting_auth` 并移除运行时请求头，不删除文件；只有同一账号重新登录并由原子应用恢复后才能继续：

Robot_H5 `v1.7.1+` 直接使用 `@robot-h5/core/bridge` 的 `invokeMbaseCapability`，无需复制下面的最小桥封装。其他技术栈可按下面的 v1 协议实现；App/PDA 仍需由业务域名提供官方 `uni.webview.1.5.8.js`，但应按宿主动态加载，不得让普通 H5 静态执行。详见[App 集成与发布](./app-integration#_2-3-底层桥接协议)。

```ts
type AppBridgeResult<T> = {
  source: 'mbase-bridge'
  type: 'capability:result'
  id: string
  ok: boolean
  data?: T
  error?: string
  reason?: string
}

type ResumableJob = {
  id: string
  status:
    | 'queued'
    | 'offline'
    | 'uploading'
    | 'paused'
    | 'waiting_auth'
    | 'failed'
    | 'completed'
  progress: number
  uploadedBytes: number
  fileSize: number
  chunkSize: number
  uploadId?: string
  lastError?: string
  result?: unknown
}

function callAppBridge<T>(
  api: string,
  payload: Record<string, unknown> = {},
  timeout = 120_000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = `upload_${Date.now()}_${Math.random().toString(36).slice(2)}`
    let timer: ReturnType<typeof setTimeout>

    const cleanup = () => {
      clearTimeout(timer)
      window.removeEventListener('mbase:bridge-result', onResult)
    }
    const onResult = (event: Event) => {
      const result = (event as CustomEvent<AppBridgeResult<T>>).detail
      if (!result || result.id !== id) return
      cleanup()
      if (result.ok) resolve(result.data as T)
      else {
        const error = new Error(result.reason || '基座能力调用失败')
        Object.assign(error, { code: result.error || 'invoke_failed' })
        reject(error)
      }
    }

    const appUni = (window as any).uni
    if (!appUni?.postMessage) {
      reject(new Error('当前页面未建立 App 基座通信通道'))
      return
    }

    window.addEventListener('mbase:bridge-result', onResult)
    timer = setTimeout(() => {
      cleanup()
      reject(new Error(`基座能力调用超时：${api}`))
    }, timeout)
    appUni.postMessage({
      data: {
        source: 'mbase-bridge',
        type: 'capability:invoke',
        id,
        api,
        payload,
        protocol: 1,
        host: 'app',
      },
    })
  })
}
```

业务调用：

```ts
const result = await callAppBridge<{ jobs: ResumableJob[] }>(
  'resumableChooseAndUpload',
  {
    source: 'album',
    max: 1,
    endpoint: import.meta.env.VITE_RESUMABLE_UPLOAD_ENDPOINT,
    metadata: {
      businessType: 'inspection',
      businessId: formId,
      companyId: companyStore.companyId,
    },
    header: { Authorization: `Bearer ${getToken()}` },
  }
)

const { jobs } = await callAppBridge<{ jobs: ResumableJob[] }>('resumableList')
const [job] = jobs
if (job) {
  console.log(job.status, job.progress, job.lastError)
}

// 分别绑定到子应用自己的“暂停 / 继续 / 取消”按钮。
const pauseUpload = (jobId: string) =>
  callAppBridge('resumablePause', { jobId })
const resumeUpload = (jobId: string) =>
  callAppBridge('resumableResume', {
    jobId,
    header: { Authorization: `Bearer ${getToken()}` },
  })
// 仅在用户明确确认后调用；取消会同时清理 App 私有文件。
const cancelUpload = (jobId: string) =>
  callAppBridge('resumableCancel', { jobId })
```

`resumableChooseAndUpload` 在文件成功进入 App 私有队列后即返回，不等待大文件全部上传，避免 WebView 桥超时。子应用应使用 `resumableList` 轮询或在 `mbase:bridge-result` 返回后刷新任务列表，直到 `completed` 再保存 `result`。

App 续传相关能力：

| API                        | 用途                       |
| -------------------------- | -------------------------- |
| `resumableChooseAndUpload` | 选择文件、持久化并开始上传 |
| `resumableList`            | 查询当前子应用任务         |
| `resumableResume`          | 继续一个或全部任务         |
| `resumablePause`           | 暂停任务                   |
| `resumableCancel`          | 取消并清理本地文件         |

#### 状态处理与业务落库

两端返回的任务核心字段一致：`id` 是客户端任务 ID，`uploadId` 是服务端会话 ID，`uploadedBytes/fileSize/progress` 用于进度展示，`lastError` 用于排查，只有 `completed.result` 才是业务附件结果。

| 状态           | 页面表现         | 子应用处理                                        |
| -------------- | ---------------- | ------------------------------------------------- |
| `queued`       | 等待上传         | 保留任务，不重复选择文件                          |
| `offline`      | 等待网络恢复     | 可提示用户，网络恢复后自动或手动继续              |
| `uploading`    | 显示 `progress`  | 允许查询、暂停；不要关闭业务表单上下文            |
| `paused`       | 已暂停           | 用户确认后调用 `resume/resumableResume`           |
| `waiting_auth` | 登录态待刷新     | 获取新 Token，并携带新 `header` 恢复              |
| `failed`       | 显示 `lastError` | 按排障表修复后继续；不可恢复时取消并重新选择      |
| `completed`    | 上传完成         | 保存 `result` 中的正式附件 ID，并允许提交业务表单 |

业务数据库只能保存 `complete` 返回的正式附件 ID/对象，不能保存任务 ID、App 临时路径、Blob 或钉钉虚拟路径。

<a id="续传验收"></a>

#### 子应用验证步骤

1. **在线基线**：选择一个至少跨 3 个分片的文件，确认状态到 `completed`，业务表单保存的是 `result` 中附件 ID。
2. **断网续传**：至少成功一个分片后关闭网络，确认变为 `offline`；恢复网络后先出现会话查询，且服务端已确认分片没有重复写入。
3. **页面或 App 重启**：上传中刷新钉钉/H5 页面或杀掉 App；重新登录后注入新 Token，调用 `resumeAll/resumableResume` 并继续。
4. **鉴权恢复**：让服务端返回 401/403，确认任务进入 `waiting_auth`，刷新 Token 后从原偏移继续。
5. **偏移冲突**：人工返回一次 409，确认客户端重新查询 `uploadedBytes`；若连续返回相同冲突，任务应进入 `failed`，不能无限请求。
6. **会话过期**：人工返回 404，确认客户端使用原 `clientRequestId` 重建会话且最终只有一个附件。
7. **暂停与取消**：暂停后偏移不再增长；取消后任务消失，App 私有文件或 IndexedDB Blob 被清理。
8. **旧链路回归**：未调用续传的页面继续验证拍照、相册和普通 `chooseImageAndUpload`，接口与交互不得变化。
9. **隔离检查**：App 中不同 `appId/origin` 不能查询、恢复或取消彼此任务；微信包中不得出现续传 SDK。

#### 常见问题与排查

| 现象/状态                                | 优先检查                                                                              |
| ---------------------------------------- | ------------------------------------------------------------------------------------- |
| `WLPortalResumableUpload` 为 `undefined` | H5 构建产物是否存在 `/mbase/sdk/portal-resumable-upload.js`、部署 base 路径和缓存     |
| `invalid_endpoint`                       | 是否为完整 HTTPS 地址、环境变量是否加载、末尾路径是否为续传服务根路径                 |
| `unsupported`                            | 当前 WebView 是否支持标准文件选择；App 场景是否误用了 H5 SDK                          |
| `persist_failed`                         | IndexedDB 是否被禁用、站点存储空间是否不足、浏览器隐私策略是否清理数据                |
| `file_unavailable`                       | WebView 缓存/站点数据是否被清理；取消旧任务后需要用户重新选择文件                     |
| 长时间 `offline`                         | 设备系统网络是否恢复、WebView 是否收到 `online` 事件；可手动调用 `resume`             |
| `waiting_auth`                           | 是否先 `configure({ getHeaders })`，新 Token 是否实际写入 `Authorization`             |
| 401/403                                  | Token、用户业务权限、会话归属；日志不得打印完整 Token                                 |
| 浏览器 CORS/预检失败                     | 服务端是否允许 `PUT`、鉴权头、`Content-Range`、`X-Upload-*`、`Idempotency-Key`        |
| 404                                      | 服务端会话 TTL 是否过短、幂等重建是否按 `clientRequestId` 返回同一业务结果            |
| 持续 409                                 | 比较客户端 `X-Upload-Offset` 与查询接口 `uploadedBytes`；检查并发写入和服务端偏移计算 |
| App 返回 `capability_denied`             | 核对子应用是否在当前环境启用并支持 App，检查 `appId`、WebView 地址和能力名            |
| App 返回 `invalid_url`                   | `endpoint` 是否与注册子应用同源；不要直接换成未经审核的文件域名                       |
| `completed` 但业务表单没有附件           | 是否漏存 `job.result`，以及完成接口返回字段是否符合业务附件契约                       |

提交问题给平台组时至少提供：运行容器与客户端版本、环境、子应用 `appId`、任务 ID、`uploadId`、状态、`uploadedBytes/fileSize/chunkSize`、最后错误、相关接口 HTTP 状态和发生时间。**不得提供完整 Token、文件内容或用户敏感数据。**

专项协议、安全要求、监控指标和完整真机矩阵继续参见[移动端断点续传能力设计与接入](./chunk-upload)。

<a id="bridge"></a>

## 7. 宿主通信、设备能力与钉钉鉴权

<a id="五桥接通信协议"></a>

### 钉钉能力桥概述

子应用运行在 iframe 内，由基座统一调用钉钉 JSAPI，通过 `postMessage` 回传结果。App/PDA 中，当前环境已启用的注册子应用接入 Core 或 v1 桥接协议后，可以调用基座提供的原生能力。调用时核对应用标识、WebView 地址与能力名称。[App 子应用接入](./app-integration#二、子应用接入-开发者必读)

### 底层协议：直接调用钉钉能力桥（仅存量兼容/排查）

新接入推荐优先使用[媒体 SDK](#media)。已经有统一 `invokeBridge()` 封装、且明确运行在钉钉 iframe 内的存量项目，可以继续使用以下 `postMessage` 协议，不必重复加载 SDK。自行实现时必须同时满足：

- 发送消息时使用配置的基座 `origin`，禁止使用 `*`。
- 接收消息时同时校验 `event.source === window.parent` 和 `event.origin === MBASE_ORIGIN`。
- 用唯一 `id` 匹配请求和响应，并在成功、失败、超时后移除监听器。
- 透传基座返回的 `error` 错误码，不能只保留错误文案，否则业务无法识别 `cancelled`。

```
子应用 iframe                     基座 mbase
  │  postMessage(invoke)            │
  │ ───────────────────────────────>│  dd.biz.util.uploadImageFromCamera()
  │                                 │  dd.device.geolocation.get()
  │                                 │  dd.biz.util.scan()
  │  postMessage(result)            │
  │ <───────────────────────────────│
```

### 能力调用

```js
// 子应用 → 基座：请求调用钉钉能力
const MBASE_ORIGIN = new URL(import.meta.env.VITE_MBASE_ORIGIN).origin

window.parent.postMessage(
  {
    source: 'mbase-bridge',
    type: 'capability:invoke',
    id: 'unique-id', // 必填，用于结果匹配
    api: 'takePhoto', // 能力名称（见下表）
    payload: { max: 1 },
  },
  MBASE_ORIGIN
)
```

### 能力结果

```js
// 成功和失败是两种响应，id 均对应请求 id。
const success = {
  source: 'mbase-bridge',
  type: 'capability:result',
  id: 'unique-id',
  ok: true,
  data: { text: '扫描结果' },
}
const failure = {
  source: 'mbase-bridge',
  type: 'capability:result',
  id: 'unique-id',
  ok: false,
  error: 'invoke_failed',
  reason: '调用失败',
}
```

### 支持的能力列表

| api                    | 说明                       | payload                                     | 返回 data                                               |
| ---------------------- | -------------------------- | ------------------------------------------- | ------------------------------------------------------- |
| `takePhoto`            | 拍照（含 iOS 降级策略）    | `{ max, uploadConfig? }`                    | `{ images: string[] }` 或 `{ uploaded: true, results }` |
| `takePhotoAndUpload`   | 拍照直传后端               | `{ max, url, formData?, header? }`          | `{ results: any[] }`                                    |
| `chooseImage`          | 从指定来源选择图片         | `{ source, max? }`                          | `{ source, files: { path, size?, fileType? }[] }`       |
| `chooseImageAndUpload` | 从指定来源选择并直传       | `{ source, max?, url, formData?, header? }` | `{ source, uploaded: true, results: any[] }`            |
| `chooseImagePersist`   | 钉钉无 ID 时短期暂存       | `{ source, max? }`                          | `{ source, items: { pendingId, previewDataUri? }[] }`   |
| `takePhotoPersist`     | 历史拍照暂存别名，固定相机 | `{ max? }`                                  | `{ source: 'camera', items: [...] }`                    |
| `uploadPendingPhotos`  | 取得业务 ID 后上传临时项   | `{ pendingIds, url, formData?, header? }`   | `{ uploaded: true, results: any[] }`                    |
| `previewPendingPhoto`  | 原生预览一个临时项         | `{ pendingId }`                             | `{ previewed: true }`                                   |
| `releasePendingPhotos` | 删除或取消时释放临时项     | `{ pendingIds }`                            | `{ releasedIds: string[], missingIds: string[] }`       |
| `getLocation`          | 获取定位                   | 无                                          | `{ latitude, longitude, accuracy, address }`            |
| `scan`                 | 扫一扫                     | `{ type: 'qrCode'\|'barCode'\|'all' }`      | `{ text: string }`                                      |
| `debugInfo`            | 获取诊断信息               | 无                                          | 签名 URL / 平台 / 入口 URL 等                           |

其中 `source` 必须由子应用根据自己的交互明确传入：

- `camera`：只调起相机。
- `album`：只从手机相册选择。

原有 `takePhoto`、`takePhotoAndUpload` 是兼容接口，仍固定使用相机，不会因为新增相册能力而变成系统二选一。`chooseImage` 返回的是钉钉本地虚拟路径，仅供钉钉客户端识别，不得作为持久化地址或使用 `fetch` 读取；需要提交业务附件时优先使用 `chooseImageAndUpload`，由钉钉原生 `uploadFile` 直传后端。

临时图片五个接口只注册在钉钉 H5 能力桥，不进入 App 或微信小程序能力表。`pendingId` 只在创建它的 `appId + origin + iframe` 中有效，不能跨页面、跨子应用或长期持久化使用。

> `resumable*` 不通过钉钉原生能力桥执行。钉钉直接调用这些能力会返回 `use_resumable_sdk`；应使用[续传 SDK `WLPortalResumableUpload`](#钉钉-普通-h5)。App 才通过原生桥调用 `resumableChooseAndUpload / List / Resume / Pause / Cancel`。

### iframe 普通消息

```js
const MBASE_ORIGIN = new URL(import.meta.env.VITE_MBASE_ORIGIN).origin

window.parent.postMessage({ title: '页面标题' }, MBASE_ORIGIN)
window.parent.postMessage({ action: 'logout' }, MBASE_ORIGIN)
window.parent.postMessage({ action: 'user-logout' }, MBASE_ORIGIN)
```

两个退出消息语义不同，不得混用：

- `action: 'logout'`：仅表示子应用接口返回 401、当前注入会话失效。基座会优先比较并续期 token；H5/钉钉和 App/PDA 若取得新 token，会用新的可信 URL 重载当前子应用，不会直接退出用户。
- `action: 'user-logout'`：表示用户主动点击“退出登录”。基座会清理统一登录态并进入登录页，不用于普通接口 401。

子应用重新收到 URL 中的 `portal_token` 时，必须始终以本次参数为权威来源，覆盖本地旧 token，并同步清理旧用户资料和权限缓存；不能因为本地已有 token 而跳过。Robot_H5 `v1.7.0+` 已内置该行为。

### 接入示例（子应用侧）

```ts
class MBaseBridgeError extends Error {
  constructor(
    public readonly code: string,
    message: string
  ) {
    super(message)
    this.name = 'MBaseBridgeError'
  }
}

// 各环境显式配置基座 origin，例如：https://mobile-sit.example.com
const MBASE_ORIGIN = new URL(import.meta.env.VITE_MBASE_ORIGIN).origin

/** 调用基座钉钉能力 */
function callBridge<T = any>(
  api: string,
  payload?: any,
  timeout = 120000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
    const timer = setTimeout(() => {
      window.removeEventListener('message', handler)
      reject(new MBaseBridgeError('bridge_timeout', `桥接超时: ${api}`))
    }, timeout)

    function handler(e: MessageEvent) {
      if (e.source !== window.parent || e.origin !== MBASE_ORIGIN) return
      const msg = e.data
      if (
        msg?.source !== 'mbase-bridge' ||
        msg?.type !== 'capability:result' ||
        msg?.id !== id
      )
        return
      clearTimeout(timer)
      window.removeEventListener('message', handler)
      msg.ok
        ? resolve(msg.data)
        : reject(
            new MBaseBridgeError(
              msg.error || 'invoke_failed',
              msg.reason || '桥接调用失败'
            )
          )
    }
    window.addEventListener('message', handler)
    window.parent.postMessage(
      { source: 'mbase-bridge', type: 'capability:invoke', id, api, payload },
      MBASE_ORIGIN
    )
  })
}

// 使用
const { images } = await callBridge<{ images: string[] }>('takePhoto', {
  max: 1,
})

// 子应用自行展示“拍摄 / 从手机相册选择”交互，点击相册后调用：
const albumResult = await callBridge<{
  source: 'album'
  files: Array<{ path: string; size?: number; fileType?: string }>
}>('chooseImage', {
  source: 'album',
  max: 1,
})

// 相册图片需要直接提交后端时，推荐使用原生直传：
const uploadedAlbum = await callBridge<{
  source: 'album'
  uploaded: true
  results: any[]
}>('chooseImageAndUpload', {
  source: 'album',
  max: 1,
  url: import.meta.env.VITE_MEDIA_UPLOAD_URL,
  formData: { businessType: 'inspection' },
  header: { Authorization: 'Bearer ...' },
})

// 新增页还没有业务 ID：先暂存，保存后再上传
const pending = await callBridge<{
  source: 'album'
  items: Array<{ pendingId: string; previewDataUri?: string }>
}>('chooseImagePersist', {
  source: 'album',
  max: 1,
})
const pendingIds = pending.items.map(item => item.pendingId)

await callBridge('uploadPendingPhotos', {
  pendingIds,
  url: import.meta.env.VITE_MEDIA_UPLOAD_URL,
  formData: {
    relativeType: 'inspection',
    relativeId: savedBusinessId,
  },
  header: { Authorization: 'Bearer ...' },
})

const loc = await callBridge<{ latitude: number; longitude: number }>(
  'getLocation'
)
const { text } = await callBridge<{ text: string }>('scan', { type: 'qrCode' })
```

### 手写签名（App 专用 `signature` 能力）

App 容器内的子应用可调用 `signature` 能力拉起基座原生签名板：用户手写确认后，基座把签名 PNG 直传到子应用指定接口，上传域名校验、`formData`/`header` 透传与 `takePhotoAndUpload` 完全一致；用户取消时返回 `cancelled` 错误码。若 `url` 省略，则不落盘上传，直接返回签名图 `image`（dataURL），由调用方自行处理。

```ts
const result = await callBridge<{
  results: Array<{ statusCode: number; data: string }>
}>('signature', {
  // 必填：子应用同源上传接口（相对路径或完整 HTTPS 地址均可）
  url: '/inspection/signature/upload',
  formData: { businessType: 'work-permit', businessId },
  header: { Authorization: 'Bearer ...' },
})
```

接入要求：

- 已注册且在当前环境启用的 App 子应用可直接调用。收到 `capability_denied` 时核对应用 ID、WebView 地址和能力名称。
- 签名图为透明背景 PNG，建议后端按附件保存并与业务单据关联。
- 同一时刻只允许一个签名请求，重复发起返回错误；签名板 5 分钟无操作自动取消。
- H5/微信小程序端不提供该能力，子应用应降级为自有签名组件或提示到 App 内操作。

### 附件预览 / 下载 / NFC / 录音（App 专用）

已注册的 App 子应用可通过 `callBridge` 调用以下能力。NFC 和录音还取决于设备支持、原生包配置与系统权限。

```ts
// 附件预览：基座下载后用系统文档查看器打开（PDF/Office/图片）
await callBridge('filePreview', {
  url: 'https://mobile-prd.example.com/prd-api/file/xxx.pdf',
  fileName: '检测报告.pdf',
})

// 附件下载：下载后经查看器「分享/存储」菜单保存
await callBridge('fileDownload', { url, fileName })

// NFC 读标签（依赖设备支持，Android 为主；不支持返回 unsupported）
const { id, tech } = await callBridge<{ id: string; tech?: string }>(
  'nfcRead',
  {
    timeoutMs: 15000,
  }
)

// 录音（三段式）：
await callBridge('audioRecord', { action: 'start', maxDuration: 60 }) // 开始
const { audio, duration } = await callBridge('audioRecord', { action: 'stop' }) // 停止并取 dataURL
await callBridge('audioRecord', { action: 'cancel' }) // 或丢弃
```

约定：

- `filePreview`/`fileDownload` 仅接受 **HTTPS 绝对地址**（文件可位于子应用源、API 网关或文件服务，不做同源限制）。
- `audioRecord` 返回 `audio` 为 `data:audio/mp3;base64,...`（format 可选 mp3/aac/wav），超过单次结果上限返回 `payload_too_large`。
- H5/微信小程序端不注册这些能力；Core 子应用会自动降级为浏览器实现。

### 子应用错误上报（report-error）

子应用可将自身未捕获错误转发给基座，汇入「网络诊断」页的错误日志，便于现场统一排障：

```ts
window.parent.postMessage(
  {
    action: 'report-error',
    message: String(error?.message || error).slice(0, 500),
    stack:
      error instanceof Error
        ? String(error.stack || '').slice(0, 1000)
        : undefined,
    page: location.pathname,
  },
  MBASE_ORIGIN
)
```

基座侧只读、脱敏（token/openid 参数打码）、限长后并入内存队列，不触发任何业务逻辑；微信小程序端暂不支持该通道。

### 现场一键诊断（设置 → 网络诊断）

设置页新增「网络诊断」入口，面向现场排障：展示运行环境、会话状态（不含 token 明文）、API 网关与各子应用源连通性耗时（小程序端因平台域名白名单限制跳过子应用探测）、本次运行捕获的错误日志，并可一键复制脱敏文本报告发给 IT。报告中的 `portal_token`/`access_token`/`openid` 等敏感参数一律打码。

---

<a id="六钉钉-jsapi-鉴权"></a>

### 钉钉 JSAPI 授权排查

子应用通过媒体 SDK 或宿主桥调用拍照、相册、上传、定位时，由门户完成钉钉签名。业务方负责提供可访问的 HTTPS 上传地址，并在上传接口校验用户、公司与附件归属。

在目标环境用钉钉真机复现。先确认门户能免登，再分别记录设备调用和业务上传的结果。

| 现象                            | 怎么查                                                                                                                      |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `No permission info for action` | 记录失败的能力和客户端版本，请门户维护方核对应用能力授权以及钉钉微应用权限                                                  |
| 签名接口失败                    | 查 `GET /integrated/dingtalk/jsapi-signature` 的状态和错误码。取当前门户容器页面 URL，去掉 `#` 及后面的片段，再整体编码一次 |
| 签名接口成功，`dd.config` 失败  | 核对钉钉错误中的验签 URL 与请求参数，确认返回的 `timeStamp` 和 `nonceStr` 用于同一次签名                                    |
| 拍照成功，上传失败              | 对比 Android 和 iOS 真机的返回，检查上传 HTTPS 地址、证书、域名白名单、接口权限和 multipart 字段                            |
| 扫码和拍照表现不同              | 扫码无需 `dd.config` 签名，单独验证拍照或定位所需的授权                                                                     |

签名响应的 `data` 包含 `agentId`、`corpId`、`timeStamp`、`nonceStr`、`signature`。排障材料保留接口状态与错误码，隐藏签名、令牌和地址中的参数值。 [签名接口说明](./dingtalk#dingtalk-jsapi-auth)

<a id="visitor"></a>

## 8. 访客模式与微信身份

微信访客接入依次确认[应用允许访客访问](#app-registration)、[受限客户端和业务页面](#七访客模式接入免账号密码)。只有业务需要识别同一微信访客时，才接入 [openid 分发](#八微信小程序-openid-分发访客身份识别)。

<a id="七访客模式接入免账号密码"></a>

### 访客模式接入（免账号密码）

> 适用场景：访客预约、进出厂物资登记等需要外部人员在微信端免账号访问的业务。

#### 子应用收到的参数

微信用户从门户访客入口进入，子应用收到 `from=portal`、受限的 `portal_token` 和 `mode=visitor`。参数在 URL 查询串中读取。使用 Hash 路由时，查询串放在 `#` 前，例如：

```text
/mbase/af/?from=portal&portal_token=<访客Token>&mode=visitor#/visitor-reservation/person
```

用 `mode=visitor` 控制可见功能，服务端按受限 Token 的 scope 拒绝非访客接口。

#### 子应用处理访客模式

在入口读取 `mode=visitor`，用本次会话更新访客模式。切换正式账号或退出时清除访客模式和访客资料。

```vue
<template>
  <van-cell
    v-if="!visitor"
    title="隐患排查"
  />
  <van-cell title="访客预约" />
</template>

<script setup lang="ts">
  const portalEntry = new URLSearchParams(window.location.search)
  const visitor =
    portalEntry.get('from') === 'portal' &&
    portalEntry.get('mode') === 'visitor'
</script>
```

#### 后端配合

1. 平台后台「客户端管理」新增访客专用客户端
2. scope 仅授予访客接口（如 `store_attach_view`、`store_attach_add`）
3. 由平台认证和基座维护方配置访客客户端及凭据，子应用接收受限 Token

<a id="访客验收"></a>

#### 访客验收清单

- [ ] 已建访客客户端，scope 仅含访客接口
- [ ] 访客路由可直接打开，正式用户切换到访客会话后不沿用旧权限
- [ ] 微信端点击「访客入口」→ 免登 → 仅显示访客功能
- [ ] 用访客 token 越权调其他接口，后端正确拒绝

---

<a id="八微信小程序-openid-分发访客身份识别"></a>

### 微信小程序 openid 分发（访客身份识别）

> 适用场景：微信小程序访客入口进入子应用（当前为智慧安防）时，子应用需要拿到微信 `openid`，用于识别同一访客并留存入场/登记记录。
>
> 该能力**仅微信小程序端生效**；钉钉/H5/App 不参与、不注入、不受影响。

<a id="81-为什么必须后端配合"></a>

#### 为什么必须后端配合

小程序前端只能通过 `uni.login`（底层 `wx.login`）拿到一次性 `code`，不能直接拿到 `openid`。
`code → openid` 必须由后端携带小程序 `appid` + `appsecret` 调微信 `jscode2session` 完成。

> `appsecret` 是小程序密钥，**严禁放到前端或子应用 URL**。

<a id="82-最佳实践流程"></a>

#### 访客入口参数

开通后，从目标微信小程序进入子应用，读取 URL 中的 `openid` 并按业务规则关联访客记录。签发与查询由平台完成，子应用提交时仍使用业务接口校验访客会话。

<a id="83-门户侧开关防止污染其它子应用"></a>

#### 申请 openid 参数

需要识别微信访客时，向门户维护方提供应用 ID、使用场景和验收账号，请其对该应用开启 `needWechatOpenid`。联调时从目标小程序进入，检查业务页能否读取 `openid`。

<a id="84-后端接口说明已上线"></a>
<a id="_84-后端接口说明已上线"></a>

#### openid 查询接口（联调核对）

| 项       | 实际值                                                      |
| -------- | ----------------------------------------------------------- |
| 方法     | `GET`                                                       |
| 路径     | `/integrated/external/wx/getOpenId`                         |
| 入参     | Query：`code`，必填。值来自 `uni.login()` 返回的 `code`     |
| 鉴权     | 无需 Bearer Token                                           |
| 后端配置 | 由平台后端维护目标小程序的 `appid` 和 `appsecret`           |
| 微信接口 | `jscode2session`                                            |
| 返回     | 统一包裹格式 `{ "code": 200, "data": { "openid": "..." } }` |
| 安全     | `session_key` 不返回前端；如需保存，由后端自行加密留存      |

实际返回体示例（成功）：

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "openid": "o_xxx"
  }
}
```

实际返回体示例（失败，如 code 无效）：

```json
{
  "code": 5000,
  "message": "获取微信openid失败(40029): invalid code, rid: ...",
  "data": null
}
```

说明：

- `openid`：用户在**当前小程序**下的唯一标识，安防访客登记场景优先使用。
- `unionid`：微信开放平台统一标识，后端目前未返回（跨公众号识别时再议）。
- `session_key`：微信会返回，但前端不需要，不能下发到子应用。

<a id="85-接口未就绪时的降级策略"></a>

#### 接口未就绪时的降级策略

取不到 `openid` 时，访客仍可携带受限 Token 进入。子应用按业务规则提示补录或重试，需绑定微信身份的操作应在身份确认后提交。排查时先确认应用已开启 openid，再核对目标环境的查询状态与错误码。

<a id="86-子应用如何获取和使用"></a>

#### 子应用如何获取和使用

在会话初始化时读取本次访客入口的 `openid`，保存在当前会话状态。页面清理 URL 参数前先读取。再次进入时取本次入口值，即使本次为空也覆盖旧值：

```ts
const params = new URLSearchParams(window.location.search)
const visitor =
  params.get('from') === 'portal' && params.get('mode') === 'visitor'
const visitorOpenid = visitor ? params.get('openid') || '' : ''
visitorStore.setWechatOpenid(visitorOpenid)
```

业务提交登记信息时带给安防后端：

```ts
await api.submitVisitorRegister({
  ...form,
  wechatOpenid: visitorStore.wechatOpenid || undefined,
})
```

建议子应用侧也做两点隔离：

- 仅在 `mode=visitor` 或访客功能页面使用该 openid，不要写入普通用户资料。
- 微信身份为必填条件的业务，缺失时先完成身份确认。支持其它身份方式的业务按业务规则走补录。

<a id="87-与钉钉能力桥的边界"></a>

#### 与钉钉能力桥的边界

| 场景                | 通信方式                   | 适用能力                | 是否携带 openid      |
| ------------------- | -------------------------- | ----------------------- | -------------------- |
| 钉钉 H5/iframe      | `mbase-bridge` postMessage | 拍照、定位、扫码        | 否                   |
| 微信小程序 web-view | 打开 URL 时追加 query      | 免登 token、访客 openid | 是（仅 opt-in 应用） |

不要把微信 openid 放进钉钉 `mbase-bridge`；不要在非微信端追加 openid；不要让未声明的子应用拿到 openid。

<a id="environment"></a>

## 9. 子应用地址与环境

<a id="十多环境配置"></a>

### 多环境配置

<a id="101-线上环境"></a>
<a id="_101-线上环境"></a>

#### 线上环境

| 环境 | 域名                      | API 前缀   |
| ---- | ------------------------- | ---------- |
| SIT  | `mobile-sit.example.com` | `/sit-api` |
| UAT  | `mobile-uat.example.com` | `/uat-api` |
| PRE  | `mobile-pre.example.com` | `/pre-api` |
| PRD  | `mobile-prd.example.com` | `/prd-api` |

<a id="102-环境切换"></a>

#### 子应用怎么选环境

- 普通接入使用与目标门户同一环境的业务 API。联调时核对入口域名、API 前缀和首个业务请求。
- 已启用托管环境的 H5 项目，等待环境 SDK 返回后再创建 API 客户端。
- 本地独立调试时用子应用自己的配置或代理指向测试 API。从门户验证免登、直达和返回时，使用已注册的测试地址。

<a id="103-非模板-h5-统一环境构建与审计"></a>

#### 非模板 H5 统一环境构建与审计

本节只面向**没有使用 Robot_H5**、但需要进入 wl-mbase 的普通 Vite / Vue CLI H5 项目。Robot_H5 已内置同一套分支映射、`build:h5` 和 `env.json`，不要重复复制本节脚本。

<a id="1031-最终约定"></a>

##### 最终约定

| 项目                   | 统一规则                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| CI 命令                | 只执行 `pnpm build:h5`                                                |
| 标准分支               | `dev → DEV`、`sit → SIT`、`uat → UAT`、`pre → PRE`、`main → PRD`      |
| 生产分支               | 只认 `main`；不存在 `prd` 生产分支                                    |
| API 真源               | 子应用启动时由当前 wl-mbase 通过受信 v1 协议下发                      |
| 子应用 `env.json`      | 记录子应用版本、分支、Commit、构建时间及 `environmentSource=wl-mbase` |
| 基座 `/mbase/env.json` | 记录当前基座的准确环境和 API；与子应用 `env.json` 组合完成发布审计    |
| Token / 公司上下文     | 完全沿用现有 URL 契约，本协议不读取、不复制、不改变                   |

`env.json` 是公开的产物身份证，不是运行时配置中心。子应用业务首屏不请求 `env.json`；实际环境通过已经完成来源校验的 WebView 消息返回，避免静态文件缓存、SPA fallback 或请求时序影响启动。

当前 v1 覆盖浏览器 H5、钉钉 iframe、App 和 Android PDA 中的远程 H5。微信小程序 WebView 不具备同等的即时双向消息条件；同时投放微信小程序的非模板项目暂不启用 `managed`，仍保留自身编译期环境配置。Robot_H5 不受此限制，也不需要改造。

<a id="1032-第一步复制无依赖构建适配器"></a>

##### 第一步：复制无依赖构建适配器

从 wl-mbase 复制：

```text
integrations/non-template-h5/portal-build-h5.mjs
  → 子应用/scripts/portal-build-h5.mjs

integrations/non-template-h5/portal.integration.json.example
  → 子应用/portal.integration.json
```

适配器仅使用 Node.js 标准库，不需要维护平台 npm 包。修改 `portal.integration.json`：

```json
{
  "schemaVersion": 1,
  "contractVersion": 1,
  "application": {
    "id": "quality",
    "name": "品质管控"
  },
  "build": {
    "command": ["pnpm", "run", "build:project"],
    "outputDir": "dist",
    "publicPath": "/mbase/zl/"
  }
}
```

- `application.id` 填申请应用入口时确认的 `appId`。
- `outputDir` 必须是项目内的产物目录，不能是绝对路径、`..` 路径或项目根目录。
- `publicPath` 必须与门户注册的 `mpPath` 一致。
- `build.command` 是数组参数，不经过 shell 拼接；必须调用项目原有构建，不能再次调用 `build:h5`。

修改子应用 `package.json`：

```json
{
  "scripts": {
    "build:project": "vite build",
    "build:h5": "node scripts/portal-build-h5.mjs"
  }
}
```

Vue CLI 项目使用：

```json
{
  "scripts": {
    "build:project": "vue-cli-service build",
    "build:h5": "node scripts/portal-build-h5.mjs"
  }
}
```

CI 不增加环境参数，也不需要额外校验步骤。适配器会拒绝非标准分支，先执行 `build:project`，成功后再生成并校验 `env.json`；项目构建失败时不会伪造环境身份证。

<a id="1033-第二步在业务初始化前获取基座环境"></a>
<a id="_1033-第二步在业务初始化前获取基座环境"></a>

##### 第二步：在业务初始化前获取基座环境

在子应用 HTML 引入基座 SDK：

```html
<script src="/mbase/sdk/portal-environment.js"></script>
```

App/PDA 场景还要按 [App 集成与发布](./app-integration#_2-3-底层桥接协议) 动态加载官方 `uni.webview.1.5.8.js`；普通 H5/钉钉不要静态加载该官方 SDK。

必须在创建 API 客户端、发起首个业务请求和挂载应用**之前**等待环境就绪：

```ts
async function bootstrap() {
  const entry = new URLSearchParams(window.location.search)
  if (entry.get('from') !== 'portal') {
    await startStandaloneApplication()
    return
  }

  const runtime = await window.WLPortalEnvironment.ready({
    appId: 'quality',
    timeout: 8000,
  })

  // 子应用在此方法内部创建 API 客户端、初始化会话并挂载页面。
  await startPortalApplication(runtime)
}

async function start() {
  try {
    await bootstrap()
  } catch (cause) {
    const error = cause as Error & { code?: string }
    renderStartupError({
      title: '应用环境初始化失败',
      message: '请核对当前环境或从门户重新进入',
      code: error.code || 'BOOTSTRAP_FAILED',
      onRetry: start,
    })
  }
}

void start()
```

不要在 `ready()` 完成前创建会立即发请求的 store，不要把失败静默回退到 SIT，也不要从 `/mbase/env.json` 读取 API 后自行切换。独立访问需要由子应用保留自己的明确启动方式；托管入口初始化失败时应展示可重试错误页，禁止空白页。

iframe 下 SDK 使用 `document.referrer` 得到精确父来源，并同时校验 `event.origin + event.source`。如果子应用的 `Referrer-Policy` 禁止 referrer，才显式传入精确 `portalOrigin`；禁止传 `*`。App/PDA 通过 `uni.postMessage` 请求，基座仅向当前已注册且地址匹配的原生 WebView 用 `evalJS` 回包。

稳定错误码：

| 错误码                    | 处理方式                                                        |
| ------------------------- | --------------------------------------------------------------- |
| `not_managed`             | 当前是独立访问；进入子应用自己的独立启动流程                    |
| `portal_origin_required`  | 补充精确 `portalOrigin` 或修正 Referrer-Policy                  |
| `app_sdk_missing`         | App/PDA 按需加载官方 uni.webview SDK                            |
| `environment_timeout`     | 检查基座版本、应用注册、`appId`、消息来源与网络后允许用户重试   |
| `environment_not_enabled` | 子应用尚未由平台组开启 `environmentMode: 'managed'`             |
| `invalid_environment`     | 返回契约不完整；记录基座版本与 Commit，停止业务请求并联系平台组 |

<a id="1034-第三步平台组灰度启用"></a>

##### 第三步：申请开启托管环境

子应用部署到 SIT 后，提供 `appId` 和测试地址，请门户维护方在该环境开启托管。通过门户进入时，应用 ID、当前页面路径和注册记录应一致。出现 `environment_not_enabled` 时先核对环境和应用授权。

<a id="1035-验收与审计"></a>
<a id="_1035-验收与审计"></a>

##### 验收与审计

1. 在 `dev / sit / uat / pre / main` 分支分别执行同一命令 `pnpm build:h5`，非标准分支必须失败。
2. 访问子应用 `/<子应用路径>/env.json`，确认 `application.id`、`environment`、`branch`、`commitSha`、`builtAt`、`publicPath` 正确。
3. 确认 `runtime.environmentSource=wl-mbase`、`environmentProtocol=1`，且文件中没有 Token、secret、password、私钥。
4. 访问 `/mbase/env.json`，确认其环境与子应用一致，并从 `runtime.apiBaseUrl` 核对实际 API。
5. 在 H5/钉钉和 App/PDA 中抓取首个业务请求，确认其 API 与当前基座一致；切换 SIT/UAT 时不能残留旧环境域名。
6. 独立打开子应用时应进入明确的独立模式或错误页，不能静默使用某个默认环境。

<a id="104-开发环境"></a>

#### 本地联调

本地 Vite 可代理子应用接口和所需的 `/mbase/sdk/`。代理目标向对应测试环境维护人员确认。免登、钉钉卡片和 App/PDA 返回用注册后的测试地址联调。

<a id="105-nginx-配置示例"></a>
<a id="_105-nginx-配置示例"></a>

#### 子应用 History 路由回退

以 `/mbase/aq/` 为例，构建产物放在 `/srv/www/mbase/aq/`。仅为子应用自己的路由前缀配置回退：

```nginx
location /mbase/aq/ {
    root /srv/www;
    try_files $uri $uri/ /mbase/aq/index.html;
}
```

发布后分别直开首页和一条深层业务地址，再刷新。若页面报脚本加载失败，检查对应 JS 地址是否返回了 HTML。子应用产物带 `env.json` 时，还需确认该地址返回 JSON、避免长缓存。

<a id="acceptance"></a>

## 10. 联调验收与问题定位

### 基础必验项

准备一个有业务权限的账号、一条真实单据和一个没有该业务权限的账号。使用需要上线的宿主和环境逐项验证：

| 操作                                                     | 通过条件                                                                |
| -------------------------------------------------------- | ----------------------------------------------------------------------- |
| 从工作台进入，再从消息或直接链接打开同一业务页面         | 工作台进入默认页，业务链接进入对应单据，刷新后仍能打开                  |
| 先用另一个账号或公司访问，再从门户进入                   | 首个业务请求使用本次 Token 和公司；菜单、按钮和单据均来自当前账号及公司 |
| 用无权限账号进入，再模拟 401、初始化接口失败和正常空列表 | 页面分别显示权限、会话失效、可重试错误及业务空状态                      |
| 从详情返回上一页，再从子应用根页返回                     | 头部、标题和返回符合当前宿主协议，门户入口可以继续使用                  |
| 核对发布地址并收集一次失败信息                           | 首个请求指向目标环境，托管应用的 `env.json` 与部署一致，诊断材料已脱敏  |

### 按接入能力验收

| 已接能力         | 现场需要确认                                                                                    |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| 消息与审批       | [按消息类型走通发送、阅读、办理和返回](#统一消息提醒接入)，完成、作废、撤销或转办后核对平台状态 |
| 拍照、相册与暂存 | [验证选取、上传和业务关联](#媒体验收)，覆盖未保存单据、用户取消和失败重试                       |
| 断点续传         | [模拟断网和会话恢复](#续传验收)，业务记录只保存最终附件                                         |
| 微信访客         | [验证访客免登、scope 和越权拒绝](#访客验收)，按需检查 openid                                    |
| 托管环境         | [核对产物、基座环境与首个业务请求](#1035-验收与审计)                                            |

### 按现象排查

| 现象                                 | 先查什么                                                                                                                     | 联系谁                         |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 工作台没有应用入口                   | 确认当前环境、宿主、账号角色和[申请信息](#app-registration)                                                                  | 门户维护方                     |
| 首页能开，业务深链接 404 或刷新白屏  | 直开相同 URL，核对[部署前缀和路由回退](#105-nginx-配置示例)                                                                  | 子应用、发布人员               |
| 钉钉门户免登失败                     | 检查免登接口的 `code/client_id` 和业务错误码，按[免登排查](./dingtalk#dingtalk-sso-error-codes)检查账号绑定与应用配置 | 认证平台                       |
| 门户已登录，业务页仍报 401           | 查看首个失败请求是否用了最新 Token，检查[会话初始化](#portal-session-bootstrap)和 `logout` 上报                              | 子应用、业务后端               |
| 公司数据串用或查不到菜单             | 核对入口 `companyId`、[公司同步](#94-数据刷新与存量接口兼容)、菜单接口和缓存。403 与正常空列表分别处理                       | 子应用、业务后端               |
| 消息缺失、跳转错误或待办未办结       | 提供模板和消息 ID，按[消息排障表](#message-troubleshooting)核对实际响应、路由和业务回写                                      | 业务发送方、消息平台           |
| 图片重复、无 ID 上传失败或临时项丢失 | 核对[上传参数、临时项状态和正式附件 ID](#media)                                                                              | 子应用、业务后端               |
| 续传停住、持续 409 或完成无附件      | 对照[续传错误码](#常见问题与排查)，查服务端偏移、幂等键和 `completed.result`                                                 | 子应用、业务后端               |
| 标题或返回异常                       | 核对宿主识别、路由 meta、上报状态和返回指令。参照[导航协议](#navigation)                                                     | 子应用，必要时与门户维护方联调 |
| 钉钉能力无权限或环境请求超时         | 分别按[钉钉授权](#六钉钉-jsapi-鉴权)和[托管环境错误码](#1033-第二步在业务初始化前获取基座环境)检查                           | 子应用、门户维护方             |
| 微信访客缺 openid                    | 先确认目标小程序与应用已开通，再对照[openid 查询接口](#84-后端接口说明已上线)                                                | 门户与微信身份接口维护方       |

反馈问题时附环境、宿主、客户端版本、应用 ID、时间、失败接口的 HTTP 状态或业务错误码，以及脱敏的关联 ID。消息问题附模板和消息 ID；续传问题附任务 ID、服务端会话 ID 和最后错误。需要门户侧信息时，从「设置 → 网络诊断」复制脱敏报告。

<a id="implementation"></a>

## 11. 接口分类清单与安全要求

<a id="integration-apis"></a>

### 11.1 会话、公司与宿主认证

HTTP 路径按目标环境的[网关前缀](#101-线上环境)使用。身份、签名、列表和审批接口的抓包记录请隐藏 Token、免登码和签名值。

| 用途                       | 方法和路径                                 | 关键参数                                                | 谁调用                           |
| -------------------------- | ------------------------------------------ | ------------------------------------------------------- | -------------------------------- |
| 同步存量接口依赖的当前公司 | `POST /hrms/user/changeCompany`            | 查询参数 `companyId`；携带当前 `portal_token`           | 使用存量当前公司接口的子应用     |
| 查询当前用户               | `GET /hrms/user/getCurUser`                | 当前 Bearer Token，返回当前用户 ID                      | 门户；联调确认登录账号           |
| 查询公司与组织范围         | `GET /hrms/user/getById`                   | 查询参数 `id`，核对返回的 `userOrganizeInfo`            | 门户；联调查公司缺失             |
| 钉钉免登                   | `GET /auth/dingtalk/login`                 | 查询参数 `code`、`client_id`（标准移动环境为 `hb_ydd`） | 门户；联调查免登失败             |
| 钉钉 JSAPI 签名            | `GET /integrated/dingtalk/jsapi-signature` | 查询参数 `url`，整体编码一次，携带当前 Bearer Token     | 门户；联调查拍照、上传和定位授权 |
| 微信 openid 查询           | `GET /integrated/external/wx/getOpenId`    | 查询参数 `code`，取响应 `data.openid`                   | 门户；联调查访客缺 openid        |

<a id="message-api-catalog"></a>

### 11.2 消息中心

门户调用，子应用联调时按下表核对。

| 功能                             | 方法和接口                                               | 实际传参或读取                                                                                                                                                                                                        |
| -------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 列表、当前列表搜索、全部消息搜索 | `GET /oams/oaMessage/listMy`                             | 分页 `current` 从 1 开始，`size=15`、`total=0`；固定 `searchPc=false`；按下表带状态参数。关键词 `title`；选中分类才带 `resourceType`；选中日期才带 `beginDate`、`endDate`（`YYYY-MM-DD`）。读取 `records/total/pages` |
| 分类字典                         | `GET /system/dictDtl/list`                               | `current=1`、`size=-1`、`dictId=BJ0MOBIHM057ELODU677Q4MP1IJPPGJI`，读取 `page.records` 的 `strKey` 作分类编码，`cname/strValue` 作名称                                                                                |
| 分类角标                         | `GET /oams/oaMessage/allRelativeMsgStatusNumber`         | 无查询参数。返回的 `allCount` 对应全部，其余按分类 `strKey` 取值                                                                                                                                                      |
| 状态计数                         | `GET /oams/oaMessage/allMsgStatusNumber`                 | 选中分类传 `resourceType`，全部省略；前台轮询的计数请求也省略。响应数组顺序为未读、已读、待办、已办。页面只给未读和待办显示角标                                                                                       |
| 前台提醒候选                     | `GET /oams/oaMessage/listMy`                             | 未读、待办各查一页，`current=1&size=5&total=0&searchPc=false`，外加各自状态参数。无关键词、日期或分类条件                                                                                                             |
| 单条或批量标读                   | `POST /oams/oaMessage/readBatch`                         | 请求体为消息 ID 数组，如 `["123"]`                                                                                                                                                                                    |
| 一键已读                         | `PUT /oams/oaMessage/allRead`                            | 选中分类时传 `?resourceType=<分类编码>`，全部省略；请求体 `{}`                                                                                                                                                        |
| 置顶与取消置顶                   | `PUT /oams/oaMessage/star`、`PUT /oams/oaMessage/unStar` | 查询参数 `id` 为消息 ID，请求体 `{}`。列表以平台返回的 `star` 为准                                                                                                                                                    |
| 泛微流程免登                     | `POST /oams/fanweiOa/token`                              | 请求体 `{}`，读取成功响应 `data` 中的一次性凭证，仅用于当前环境的泛微免登入口，排查时隐藏 `singleToken`                                                                                                               |

`searchPc=false` 只在 `listMy` 上发送，平台据此过滤 PC 端消息。解释列表和角标差异时，应对照各自实际请求及平台响应。

| 列表状态      | 查询参数           |
| ------------- | ------------------ |
| 未读 `unread` | `type=1&hasRead=0` |
| 已读 `read`   | `type=1&hasRead=1` |
| 待办 `todo`   | `type=2&handled=0` |
| 已办 `done`   | `type=2&handled=1` |

`POST /oams/oaMessage/finishBatch` 和 `POST /oams/oaMessage/removeBatch` 的前端封装接收消息 ID 数组，当前消息页无调用入口。业务办结和撤销见第 11.3 节。

<a id="oams-business-apis"></a>

### 11.3 消息发送与状态回写

使用项目已有的 `MessageServiceUtil` 或平台 SDK。下表为业务服务接入 OAMS 的接口约定，联调时核对目标环境的 SDK 版本、路由与返回。接收人、分类和类型以模板与实际发送结果为准。

| 业务动作   | OAMS 接口                           | 参数和调用时机                                                                                     |
| ---------- | ----------------------------------- | -------------------------------------------------------------------------------------------------- |
| 发送       | `POST /oams/oaMessage/send`         | JSON 请求体。传模板 `tempNo`、接收人、模板变量及 `relativeId/relativeType`；需跳转时传对应地址字段 |
| 办结       | `POST /oams/oaMessage/finish`       | 查询参数 `relativeId/relativeType` 与发送一致。在业务处理成功后调用                                |
| 撤销或取消 | `DELETE /oams/oaMessage/remove`     | 查询参数 `relativeId/relativeType` 与发送一致。在业务取消或作废成功后处理                          |
| 转办       | `POST /oams/oaMessage/updateUserNo` | 按 SDK 传关联记录、关联类型、原接收人和新接收人。业务权限随转办更新                                |

重试发送时按业务事件去重。联调时保存业务关联键，核对待办已从原列表移出、进入已办或转交给新接收人。

<a id="approval-api-catalog"></a>

### 11.4 审批查询与操作

下表用于核对门户审批请求。通过、驳回、作废、沟通、加签和转审由审批服务校验当前账号和节点权限。

| 用途                   | 方法和路径                                           | 关键参数                                                                            |
| ---------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| 待办详情               | `GET /flow/flowComment/getFlowCommentInfo`           | 查询参数 `id`（实例 ID）、`commentId`（待办 ID）                                    |
| 流程查看               | `GET /flow/flowComment/getFlowInfo`                  | 查询参数 `instanceId`                                                               |
| 历史版本               | `GET /flow/personalFlow/getFlowHandleHistory`        | 查询参数 `id`（实例 ID）、`version`                                                 |
| 通过或重提             | `PUT /flow/flowComment/approve`                      | 请求体含 `id`（待办 ID）、`comment`、`marks: []`、`carbonCopyPersons: []`           |
| 驳回                   | `PUT /flow/flowComment/refuse`                       | 请求体同上                                                                          |
| 作废                   | `DELETE /flow/flowInstance/drop`                     | 查询参数 `flowId`（实例 ID）                                                        |
| 查沟通状态             | `GET /flow/flowInstanceCommentTalk/getByCommentId`   | 查询参数 `commentId`                                                                |
| 批量查沟通状态         | `POST /flow/flowInstanceCommentTalk/getByCommentIds` | 请求体为待办 ID 数组；移动审批详情使用单条查询                                      |
| 发起沟通               | `POST /flow/flowInstanceCommentTalk/startTalk`       | 请求体 `talk` 含 `commentId/instanceId`；`users[]` 含 `commentId/instanceId/userNo` |
| 提交沟通回复           | `POST /flow/flowInstanceCommentTalk/commitTalk`      | 请求体 `commentId/msg`                                                              |
| 取消沟通               | `POST /flow/flowInstanceCommentTalk/cancelTalk`      | 查询参数 `commentId`；请求体 `{}`                                                   |
| 加签                   | `POST /flow/flowInstance/addSignature`               | 请求体 `commentId/userNos/comment`                                                  |
| 转审                   | `PUT /flow/flowComment/relay`                        | 查询参数 `id`（待办 ID）、`comment`、`relayUserNo`；请求体 `{}`                     |
| 查沟通、加签或转审人员 | `GET /hrms/user/list`                                | `strNameOrAccount` 为关键词，首屏 `current=1&size=20`                               |

<a id="message-field-catalog"></a>

### 11.5 消息字段

| 字段                              | 联调时核对什么                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------- |
| `id`                              | 平台生成的消息 ID，用于定位记录、标读和置顶                                                  |
| `tempNo`                          | 模板编码；`FLOW_*` 优先按审批规则分流                                                        |
| `title/content`                   | 标题和正文；关键词查询使用 `title`                                                           |
| `type`                            | `1` 通知，`2` 待办                                                                           |
| `hasRead/handled`                 | 阅读状态和办理状态分别核对                                                                   |
| `resourceType`                    | 消息分类编码，与业务分类字典的 `strKey` 对应                                                 |
| `relativeId/relativeType`         | 发送、办结、撤销和转办使用同一业务关联键；站内 FLOW 消息优先用 `relativeId` 取待办 ID        |
| `showUrl`                         | 普通消息的移动业务地址；FLOW 消息在这里提供流程入口参数                                      |
| `pcShowUrl`                       | PC 地址配置项，联调时核对 PC 查询实际返回的 `showUrl`                                        |
| `terminals/detailList`            | 投递端与通道配置；列表响应和日志不得带通道凭据                                               |
| `star/starTime`                   | 置顶状态和时间                                                                               |
| `businessType/domainCode/appCode` | 按平台返回核对领域或应用归属；`appCode` 可用于识别应用提醒，普通消息的页面地址仍读 `showUrl` |

审批业务页地址按[流程发起和详情返回](#approval-integration)核对 `mobileBusinessUrl` 和 `flowInstance.mobileBusinessUrl`。钉钉链接参数按[卡片入口配置](#钉钉消息单点跳转)核对。

### 11.6 子应用 SDK 和通信协议

| 用途                           | 接入资料                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------- |
| 接收入口会话                   | [登录和公司 URL 参数](#92-子应用-url-参数)                                                        |
| 媒体选择、上传、暂存和水印     | [媒体 SDK、上传字段与返回](#media)                                                                |
| 断点续传                       | [续传会话、分片与完成](#resumable)                                                                |
| 页面状态、标题、返回和设备能力 | [页面状态](#权限与异常页面协同-避免子应用空白) · [导航](#navigation) · [宿主桥](#支持的能力列表) |
| 托管环境                       | [环境 SDK 参数、返回和错误码](#1033-第二步在业务初始化前获取基座环境)                             |

<a id="十一安全注意事项"></a>

### 11.7 接入安全要求

- 子应用通过 HTTPS 接收基座提供的最新 `portal_token`。日志、截图、错误上报和复制的诊断信息均须脱敏。
- 子应用后端用 `portal_token + companyId` 校验公司、菜单与数据权限。`companyName` 仅用于展示。
- 移动地址使用当前环境受信来源和已登记的子应用前缀。新钉钉消息使用 `/mbase/relay.html`，点击地址与门户同源。
- iframe 通信校验来源和发送窗口。普通容器将 `logout` 用于会话校验或续期，`user-logout` 用于主动退出。审批只读内嵌页按[专用重载约定](#审批摘要完整详情与作废闭环v37)处理。
- 消息列表、客户端日志和诊断信息须排除钉钉等外部通道的凭据。
