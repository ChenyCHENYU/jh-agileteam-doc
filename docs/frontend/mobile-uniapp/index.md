---
description: "了解移动端基座职责，查阅 H5 子应用接入、消息路由、多端运行和发布配置。"
---

# 移动端 uniApp — 概览 & 技术选型

接入已有门户时，先向平台组确认目标环境、应用前缀和菜单入口，再按[子应用 10 分钟接入](./quick-access)验证登录、返回和权限。维护基座的开发者可继续查阅本页的运行和构建配置。

## 基座定位

`wl-mbase` 是基于 Vue 3、UniApp 和 TypeScript 的移动端门户。用户在门户登录一次，即可进入已授权的子应用。基座提供登录态、公司上下文、导航和设备能力，子应用负责自己的页面与业务权限。

| 你要做什么 | 从哪里查 | 验证重点 |
| --- | --- | --- |
| 接入一个 H5 子应用 | [应用注册](./integration#app-registration) · [快速接入](./quick-access) | 从目标环境的门户打开，核对当前公司、菜单权限和返回行为。 |
| 配置通知、业务待办或审批 | [消息类型及配置总览](./message-center#message-types) · [业务表单按钮与页签](./integration#approval-business-display) | 对照移动列表记录和审批实例，确认弹窗、WebView 或内嵌页签。 |
| 配置钉钉卡片 | [列表、业务页与审批入口](./integration#钉钉消息单点跳转) | 检查点击目标、编码层次和关闭后返回的消息分类。 |
| 上传图片或大文件 | [图片水印](./watermark) · [断点续传](./chunk-upload) | 验证目标宿主的拍摄、选图、上传和断网恢复。 |
| 在 App 或 PDA 调用设备 | [宿主能力](./app-integration#三、子应用调用宿主能力) · [真机调试](./app-integration#六、android-真机调试) | 核对目标环境是否启用该应用、App 支持范围和设备权限。 |
| 接入钉钉免登和 JSAPI | [钉钉集成](./dingtalk) | 用实际入口验证免登、标题同步和所需 JSAPI。 |

### 四端运行架构

| 运行端 | 子应用容器 | 设备能力 |
| --- | --- | --- |
| 钉钉 H5 | 通过 iframe 加载，使用钉钉导航栏 | 通过门户桥接调用钉钉 JSAPI，按能力完成鉴权和授权 |
| 浏览器 H5 | 通过 iframe 加载，使用门户导航栏 | 取决于浏览器支持范围和用户授权 |
| App / PDA | 原生 WebView，带 `mbase_host=app` | 通过宿主桥接调用已支持的设备能力 |
| 微信小程序 | 小程序 `<web-view>` | 受小程序业务域名与运行环境限制 |

## 技术栈

| 模块 | 技术选型 |
| --- | --- |
| 跨端页面与构建 | Vue、UniApp、TypeScript、Vite |
| 状态与持久化 | Pinia、持久化插件、`uni.storage` |
| 组件与样式 | wot-design-uni、UnoCSS、SCSS |
| 质量检查 | 静态检查、类型检查和项目契约测试 |

## 基座核心能力

### 统一登录

- OAuth2 密码模式（Password Grant）+ RSA 非对称加密传输密码
- 钉钉 H5 微应用内自动免登：`requestAuthCode` 换系统 token，失败时不露出账号密码登录框
- 登录一次，所有子应用免登（SSO）
- **访客模式**：OAuth2 `client_credentials` 换取受限 token，外部人员免账号密码进入（仅微信小程序端）

### 子应用免登集成

1. 门户完成登录，确定当前公司，保留本次入口的目标路由和业务参数。
2. 子应用在路由守卫跳转前[初始化门户会话](./integration#portal-session-bootstrap)，核对 `portal_token` 和公司上下文。
3. 子应用按当前身份和公司请求菜单、权限和单据。无权限时提示原因，保留返回入口。

### 钉钉消息单点跳转

卡片通过本环境的 `/mbase/relay.html` 进入指定列表、业务页面或平台审批。直达时先建立对应列表，用户通过门户返回可继续处理同一类消息。详见[钉钉卡片配置](./message-center#message-dingtalk-entry)和[站内点击规则](./message-center#message-types)。

### 公司上下文

用户在门户切换公司后再进入子应用，按本次入口传入的 `companyId` 加载数据。`companyName` 用于展示，权限由业务服务校验。见[公司上下文与数据刷新](./integration#九公司上下文透传)。

### 钉钉 JSAPI 鉴权与桥接

- 进入子应用时惰性 `dd.config` 签名鉴权（拍照/定位为敏感 API，必须鉴权），按 URL 缓存
- 非敏感 API（扫码）免鉴权
- 子应用 iframe 受限无法直调 JSAPI，由基座统一代理
- **推荐使用跨端媒体 SDK**：子应用加载 `/mbase/sdk/portal-media.js` 后通过 `window.WLPortalMedia.chooseImage / chooseImageAndUpload`（`source: 'camera'|'album'`，支持多图）完成拍摄/相册/上传，跨端一致；原始 `mbase-bridge` postMessage 协议仅作存量兼容与排障
- 媒体 SDK 详细接入、错误码与验收清单见 [H5 子应用集成方案](./integration#五桥接通信协议)，钉钉 SSO / JSAPI 鉴权 / 真机调试见 [钉钉集成方案](./dingtalk)

### HTTP 请求层

请求去重、路由切换自动取消、401 防抖（只弹一次）、refresh_token 静默续期。

---

<a id="多端编译目标"></a>

## 快速开始

基座开发者在 `wl-mbase` 根目录执行 `pnpm install`，按目标端选择联调命令。接入已有门户的子应用可直接按[快速接入](./quick-access)联调。

## 常用命令

| 目标 | 本地联调 | 构建或准备发布材料 |
| --- | --- | --- |
| H5、钉钉 | `pnpm dev:h5` | `pnpm build:h5` 按发布分支选择环境 |
| 微信小程序 | `pnpm dev:wx` | SIT 示例 `pnpm build:wx -- --env sit` |
| App / PDA | `pnpm dev:app` | SIT 示例 `pnpm package:app -- --env sit`，再用 HBuilderX 打包 |

`pnpm test:contracts` 运行契约测试，`pnpm check:quality` 同时检查类型、代码规范及契约。App 打包目录和签名见 [App 集成与发布](./app-integration)。

## 目录结构

```
wl-mbase/
├── docs/                        # 项目文档（集成文档/钉钉免登/JSAPI鉴权/真机调试/审批流/消息中心）
├── public/
│   └── relay.html               # 钉钉消息单点跳转静态中转页
├── env/                         # 多环境配置（Vite 编译时注入）
│   ├── .env                     # 公共基础变量
│   ├── .env.development         # 开发环境
│   ├── .env.sit                 # SIT 测试环境
│   ├── .env.uat                 # UAT 预发布环境
│   ├── .env.pre                 # PRE 预生产环境
│   └── .env.production          # PRD 生产环境
├── mock/                        # Mock 数据（vite-plugin-mock-dev-server）
├── scripts/                     # 构建辅助脚本（postbuild-mp-weixin.cjs 等）
├── src/
│   ├── api/                     # 接口层
│   │   ├── factory.ts           #   请求实例工厂
│   │   └── modules/             #   业务模块（user/company/message/dingtalk/approval/wechat）
│   ├── components/global/       # 全局组件（easycom 自动注册）
│   │   ├── C_Header/            #   顶部导航栏（钉钉/通用自适应）
│   │   ├── C_Layout/            #   页面骨架布局
│   │   ├── C_Tabbar/            #   底部标签栏
│   │   ├── C_Logo/              #   企业 Logo
│   │   └── C_VirtualStatusBar/  #   虚拟状态栏（钉钉环境适配）
│   ├── composables/             # 组合式函数（locale.ts 语言切换 / use-logout.ts 统一退出）
│   ├── config/
│   │   ├── env.ts               # 运行时环境变量（VITE_* 优先，硬编码兜底）
│   │   └── portal-apps.ts       # 子应用注册表（名称/图标/URL/角色/排序/平台/访客）
│   ├── constants/               # 全局常量（应用标识、OAuth 凭据等）
│   ├── directives/              # 自定义 Vue 指令
│   ├── pages/
│   │   ├── index/               # 工作台首页（子应用入口列表）
│   │   ├── login/               # 登录页（OAuth2 密码模式 + RSA + 访客入口）
│   │   ├── launch/              # 冷启动停留页（消费 redirect，避免被默认跳转覆盖）
│   │   ├── relay/               # 旧 SPA 中转入口（兼容历史消息配置）
│   │   ├── approval/detail/     # 基座审批详情和业务表单入口
│   │   ├── message/             # 消息中心
│   │   ├── profile/             # 个人中心
│   │   ├── scan/                # 扫码（分包，调钉钉原生扫码）
│   │   ├── settings/            # 设置 / 修改密码（分包）
│   │   └── webview/             # H5 子应用容器（分包，核心集成点）
│   │       ├── index.vue        #   容器组件 + 消息分发
│   │       ├── mp-webview.vue   #   小程序 <web-view> 组件
│   │       ├── bridge-capabilities.ts # 能力桥接处理（拍照/定位/扫码）
│   │       ├── photo-utils.ts   #   图片归一化（dataURI/fetch/base64）
│   │       └── data.ts          #   常量（超时/进度/动画时长）
│   ├── static/                  # 静态资源（图片 / 字体）
│   ├── stores/modules/          # Pinia 状态
│   │   ├── app.ts               #   应用全局状态（系统信息/加载状态）
│   │   ├── company.ts           #   公司上下文（组织关系/选择/错误态）
│   │   ├── user.ts              #   用户状态（token/权限/角色/登录态）
│   │   └── message.ts           #   消息中心状态
│   ├── styles/                  # 全局样式 & mixins
│   ├── types/                   # TypeScript 类型定义
│   ├── utils/
│   │   ├── http.ts              # HTTP 封装（去重/取消/重试/401防抖）
│   │   ├── http-helpers.ts / http-types.ts  # HTTP 辅助与类型
│   │   ├── router.ts            # 路由守卫（鉴权/权限/已登录拦截）
│   │   ├── rsa.ts               # RSA 密码加密
│   │   ├── dingtalk/            # 钉钉 JSAPI 工具集（按职责拆分）
│   │   │   ├── shared.ts        #   环境检测/JSAPI加载/通用调用/类型
│   │   │   ├── config.ts        #   dd.config 鉴权/初始化/导航栏/诊断
│   │   │   ├── photo.ts         #   拍照/选图（渐进增强）
│   │   │   ├── upload.ts        #   文件上传/拍照直传（安卓/iOS 双路）
│   │   │   └── device.ts        #   定位/扫码（非敏感API免鉴权）
│   │   ├── dingtalk-redirect.ts # 钉钉消息 redirect 捕获/白名单/跳转消费
│   │   ├── flow-message.ts      # 审批流消息分流
│   │   ├── visitor-auth.ts      # 访客模式（client_credentials 换 token）
│   │   ├── wechat-openid.ts     # 微信 openid 获取（访客身份识别）
│   │   ├── user-identity.ts     # 用户账号标识归一化
│   │   ├── app-layout-prefs.ts  # 布局偏好
│   │   ├── logger.ts            # 日志
│   │   └── error-handler.ts     # 全局错误处理
│   ├── manifest.json            # 多端平台配置（AppID / 权限 / H5 路由）
│   └── pages.json               # 页面路由 & tabbar 配置（主包+分包）
├── vite.config.js
├── uno.config.ts
└── package.json
```

---

<a id="多环境地址对照"></a>

## 多环境配置

H5 发布分支 `dev`、`sit`、`uat`、`pre`、`main` 分别对应开发、SIT、UAT、预生产、生产环境。`pnpm build:h5` 校验分支和环境是否一致。联调时保持卡片中转页、子应用及 API 同属目标环境，详见[环境与网关配置](./integration#environment)。

## 平台检测与钉钉集成

平台检测无独立 `platform.ts`，统一通过 UniApp 条件编译 + 钉钉 `isDingTalkEnv()`（基于 UA）实现：

| 平台          | 检测方式                           | 特殊处理                                    |
| ------------- | ---------------------------------- | ------------------------------------------- |
| 微信小程序    | UniApp 条件编译 `#ifdef MP-WEIXIN` | `<web-view>` 嵌入子应用，无自定义导航栏     |
| App           | UniApp 条件编译 `#ifdef APP-PLUS`  | webview 组件 + 自定义玻璃态导航栏           |
| 钉钉 H5       | `isDingTalkEnv()`（UA 含 DingTalk）| 隐藏自定义导航栏，注入 JSAPI 桥接           |
| 普通浏览器 H5 | 默认 fallback                      | 完整自定义导航栏，Vite devServer 代理调试   |

`src/utils/dingtalk/` 封装钉钉 JSAPI 能力，**非钉钉环境下所有 API 安全 no-op**，不影响其他平台。主要导出：

| API                          | 作用                                   |
| ---------------------------- | -------------------------------------- |
| `initDingTalk()`             | `App.vue#onLaunch` 初始化              |
| `dingtalkConfig()` / `dingtalkReady()` | dd.config 签名鉴权 / ready 等待 |
| `setDingTalkTitle(title)`    | 同步页面标题到钉钉原生导航栏           |
| `getDingTalkAuthCode()`      | 获取免登 authCode                      |
| `dingtalkTakePhoto()` / `dingtalkChooseImage()` | 拍照 / 选图（含 iOS 降级） |
| `dingtalkTakePhotoAndUpload()` | 拍照直传后端                         |
| `dingtalkChooseImageAndUpload()` | 选图直传后端（`source: 'camera'\|'album'`） |
| `dingtalkGetLocation()`      | 定位（gcj02，需鉴权）                  |
| `dingtalkScan()`             | 扫一扫（免鉴权）                       |
| `getDingTalkDebugInfo()`     | 签名诊断信息                           |

> 钉钉微应用上线前需在钉钉开放平台配置：**微应用首页 URL** 和 **JSAPI 安全域名**。

---

## 已注册子应用

[应用注册表](./integration#app-registration)列出应用 ID、公开前缀和适用环境。业务消息使用公开移动路由，例如 `/mbase/aq/education/myStudyExams`。接入时检查路由是否已发布、网关是否回退到本应用入口，参见[设备请购案例](./message-center#message-route-device-example)。

## 核心功能页面

| 页面               | 路径                        | 包类型 | 说明                                           |
| ------------------ | --------------------------- | ------ | ---------------------------------------------- |
| 工作台首页         | `pages/index/index`         | 主包   | 子应用图标入口列表，支持角色/平台过滤          |
| 登录页             | `pages/login/index`         | 主包   | OAuth2 密码模式 + RSA + 微信访客入口           |
| 冷启动停留页       | `pages/launch/index`        | 主包   | 已登录冷启动消费 redirect，避免默认跳转覆盖    |
| 旧 SPA 中转入口    | `pages/relay/index`         | 主包   | 兼容历史消息配置（新消息首选 `relay.html`）    |
| 审批详情页 | `pages/approval/detail/index` | 分包 | 按权限办理或查看审批，按配置展示完整业务表单入口 |
| 消息中心 | `pages/message/index` | 主包 | 未读、已读、待办、已办，支持按分类和关键词查找 |
| 个人中心           | `pages/profile/index`       | 主包   | 用户信息、语言切换、退出登录                    |
| 子应用容器 | `pages/webview/index` | 分包 | 打开已注册的移动业务页面 |
| 泛微流程（App） | `pages/webview/weaver` | 分包 | 在独立页面查看泛微流程 |
| 扫码               | `pages/scan/index`          | 分包   | 调用设备摄像头扫码                              |
| 设置 / 修改密码    | `pages/settings/index`      | 分包   | 主题/语言/密码修改等个人设置                    |

---

## 全局组件（C_ 系列）

所有全局组件通过 `easycom` 规则（`^C_(.*) → @/components/global/C_$1/index.vue`）**自动注册**，无需手动导入：

| 组件                     | 功能                                              |
| ------------------------ | ------------------------------------------------- |
| `<C_Header />`           | 自定义导航栏，玻璃态效果，支持多端（含钉钉适配）  |
| `<C_Layout />`           | 页面通用布局容器，处理安全区域 padding            |
| `<C_Tabbar />`           | 底部 Tab 导航（工作台/消息/个人中心）             |
| `<C_Logo />`             | 品牌 Logo，支持主题切换                           |
| `<C_VirtualStatusBar />` | H5/App 虚拟状态栏，补偿原生状态栏高度             |
