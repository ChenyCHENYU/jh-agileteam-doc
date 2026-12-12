---
title: 开发环境
description: 按项目类型选择开发工具链，配置内网依赖、IntelliJ IDEA 和 VS Code，并完成本地验证。
pageClass: guide-page
---

# 开发环境

先按[开工前准备](./project-readiness)确认仓库、联调环境和权限。接下来，在实际使用的 IDE 和终端里核对工具版本、安装依赖，并验证首个页面或接口。

## 开始前确认 {#prerequisites}

| 当前情况 | 先做什么 |
| --- | --- |
| 新建 PC 或移动 H5 业务工程 | 先备好 Node.js、pnpm 和 Git，再[用金恒脚手架选择对应模板并生成工程](./getting-started#scaffold)。生成后进入项目目录，按 `.nvmrc` 和 `package.json` 复核版本并安装锁定依赖。 |
| 需要平台基座 | 由平台同事提供基座工程、使用分支和联调入口，拿到后按该仓库说明配置。 |
| 接手现有工程 | 确认已切到目标分支，在仓库根目录看当前分支的版本声明、锁文件和启动脚本。 |
| 云桌面或内网开发 | 在实际开发终端确认制品库可读。访问入口超时或失败时，按[IP 开通验证表](./project-readiness#ip-access-verification)核对接入路径。 |

## 选你的项目类型 {#toolchain}

<div class="environment-paths">
  <a class="environment-path" href="#pc-start">
    <strong>PC 管理端</strong>
    <span>示例 <code>demo-admin</code></span>
    <span>先核对 Node.js、pnpm 和平台包源，再选联调方式。</span>
    <span class="environment-path-action">查看 PC 联调方式 <span aria-hidden="true">→</span></span>
  </a>
  <a class="environment-path" href="#mobile-h5">
    <strong>移动端 H5</strong>
    <span>示例 <code>demo-h5</code></span>
    <span>装好前端工具链，先验证独立运行，再接宿主。</span>
    <span class="environment-path-action">查看 H5 验证方式 <span aria-hidden="true">→</span></span>
  </a>
  <a class="environment-path" href="#mobile-base">
    <strong>移动端基座</strong>
    <span>示例 <code>demo-mobile-shell</code></span>
    <span>从平台同事拿到基座后，按仓库说明跑通 H5 和本地 Mock。</span>
    <span class="environment-path-action">启动移动端基座 <span aria-hidden="true">→</span></span>
  </a>
  <a class="environment-path" href="#java">
    <strong>Java 服务</strong>
    <span>示例 <code>demo-service</code></span>
    <span>本例使用 JDK 8 和 Maven 3.6+。</span>
    <span class="environment-path-action">配置 IDEA 与 Maven <span aria-hidden="true">→</span></span>
  </a>
</div>

以下示例使用脱敏项目名。遇到版本或联调配置差异时，按本轮工作的目标分支核对。

## 前端环境 {#frontend}

### 确认 Node.js 和 pnpm {#frontend-versions}

先用 `.nvmrc` 选 Node.js，再看 `package.json` 的 `engines` 和 `packageManager`。分别核对允许运行的版本范围和该工程使用的包管理器版本。

| 工程 | Node.js 从哪里看 | pnpm 从哪里看 |
| --- | --- | --- |
| PC / H5 新模板 | `.nvmrc` 选 24，`engines` 同时允许 22.13 起的 22.x | `packageManager` 声明 `pnpm@11.8.0` |
| 存量 PC 业务子系统 | 已核对的子系统在 `.nvmrc` 选 22 | 子系统清单声明 `pnpm@10.34.5` |
| PC 公共应用 | 已核对的公共应用在 `.nvmrc` 选 22 | 清单未声明 `packageManager`，对照目标分支的 README 或构建配置 |
| 移动端基座 | README 要求 Node.js 18 起 | README 要求 pnpm 10 起，切分支或换目标端时核对相应构建说明 |

macOS 和 Linux 使用 nvm 时，可在仓库根目录执行 `nvm install`、`nvm use`。Windows 用本机的版本管理工具切到相同版本。切换后，用下面三条命令确认实际开发终端里的版本。

```bash
node --version
pnpm --version
git --version
```

例如接手上表的存量 PC 子系统时，同一个开发终端应显示 Node.js 22.x、pnpm 10.34.5。若外部终端和 VS Code 集成终端输出不同，先关掉旧终端新开一个，再检查所用终端配置和 PATH。

用金恒脚手架生成业务工程前，可先运行 `npx @agile-team/jh4j-cloud-cli doctor` 检查 Node.js、pnpm 和 Git。环境检查通过后，进入[脚手架创建流程](./getting-started#scaffold)选择 PC 管理端或移动 H5 模板。

### 安装锁定依赖 {#frontend-install}

**先确认包源。** 在项目根目录检查 `.npmrc`。PC 平台项目用到 `@jhlc` 私有包，按分支确认默认源和 `@jhlc:registry`，再按团队提供的方式配置访问凭证。H5 和移动基座按各自仓库的包源安装。

```bash
pnpm config get registry
pnpm config get '@jhlc:registry'   # PC 平台项目
pnpm install --frozen-lockfile     # 仓库有 pnpm-lock.yaml 时
```

| 看到什么 | 先查哪里 |
| --- | --- |
| 公共包能装，平台包报 `401` 或 `403` | 先核对 `@jhlc:registry` 和实际开发终端的制品库权限。 |
| 安装请求超时 | 从当前终端检查内网或 VPN 访问范围，确认包源地址对应本轮网络。 |
| `ERR_PNPM_OUTDATED_LOCKFILE` | 先对齐目标分支的 `package.json`、`pnpm-lock.yaml` 和 pnpm 版本。确认本次确实改了依赖后，再按项目约定更新锁文件。 |

## PC 管理端联调 {#pc-start}

[安装锁定依赖](#frontend-install)后，先用 `pnpm dev` 确认页面能跑，再按本轮任务切换本地后端或公共应用。切换方式前，先停止当前工程的开发服务器，腾出原来的端口。

| 要验证的场景 | 命令 | 怎么确认 |
| --- | --- | --- |
| 先跑通远端联调 | `pnpm dev` | 打开目标菜单，在浏览器 Network 里核对首个业务请求的 API 前缀与响应。 |
| 联调本地业务后端 | `pnpm dev:local` | 启动目标服务，核对 Vite 的代理目标，再看服务日志确认请求命中本机。 |
| 联调本地公共应用 | `pnpm dev:public` | 先启动公共应用，确认联邦入口加载成功，再打开子系统页面。 |

模板生成的工程在 `project.config.json` 查 `environments`、`localBackendUrl` 和 `localPublicUrl`。没有该文件的存量工程，从 `vite/config/`、启动脚本和 `.env.local.example` 找实际配置入口。下面是在支持 `ENV_LOCAL_API` 的子系统中切换单个接口前缀的写法。

```dotenv
# .env.local，换成自身工程的接口前缀和本机端口
ENV_LOCAL_API=orders=http://127.0.0.1:10010
```

公共应用的地址和联邦入口按工程配置核对。接手公共应用本身时，先看该仓库的 `scripts`，已核对的公共应用默认以 SIT 模式启动。[PC 开发模式](/frontend/pc/#开发模式)

## 移动端联调 {#mobile-start}

### 移动 H5 选择运行预设 {#mobile-h5}

| 需要验证什么 | 启动方式 | 成功标志 |
| --- | --- | --- |
| 本地演示和页面行为 | `pnpm dev` 默认进入 `development` 下的 `demo` 预设 | 能打开页面、切换路由并收到 Mock 响应。 |
| 独立 H5 连真实接口 | 在 Bash 或 Git Bash 运行 `ROBOT_H5_PROFILE=standalone pnpm dev` | 配好联调接口后，能从 H5 登录页进入并请求真实服务。 |
| 移动基座里的子应用 | `pnpm dev:integrated` 使用 SIT 配置 | 从宿主入口打开子应用，验证会话交接、公司上下文和返回路径。 |

页面入口、Tab 和模块看 `build/app-profiles.json`。服务地址和 API 前缀从 `project.config.json` 与 `build/environments.json` 核对，重点看当前模式的 `VITE_GLOB_API_URL` 和 `VITE_GLOB_API_URL_PREFIX`。历史分支若还有 `.env.*`，按该分支配置的加载顺序核对生效值。

### 移动端基座先跑 H5 {#mobile-base}

需要本地联调时，先拿到平台同事提供的基座工程和目标分支。装好锁定依赖后运行 `pnpm dev:h5`，确认门户页面和本地 Mock 可用。当前基座 README 中的 SIT 本地联调入口为 `pnpm exec uni --mode sit -p h5`。从门户打开目标子应用，确认跳转、宿主身份和返回链路。

验证 H5 与准备 App / PDA 的开发机是两项工作。进入 App / PDA 场景时，按[移动端基座的 App 接入说明](/frontend/mobile-uniapp/app-integration)检查对应的运行工具和设备。

## Java 环境 {#java}

### 对齐 IDEA 和终端的 JDK {#java-sdk}

先看目标模块及父 `pom.xml` 的编译设置。已核对的 Java 聚合工程编译目标是 Java 8，团队后端指南要求 Maven 3.6 起。

**项目 SDK。** 用 IDEA 打开根 `pom.xml`，在 **文件 → 项目结构 → 项目** 检查 SDK 和语言级别。示例项目使用 JDK 8。

<figure class="environment-figure">
  <button type="button" data-image-preview aria-label="预览 IDEA 项目 SDK 截图" class="environment-image-button">
    <img src="/images/guide/environment/idea-demo-sdk.webp" width="786" height="202" loading="lazy" decoding="async" alt="IntelliJ IDEA 的 demo-service 项目结构，SDK 和语言级别均为 Java 8">
    <span class="environment-preview-label" aria-hidden="true">放大预览</span>
  </button>
  <figcaption>IDEA 实拍。项目名称使用 <code>demo-service</code>，此处查看 SDK 和语言级别。</figcaption>
</figure>

**Maven 实际执行的 JDK。** 打开 **设置 → 构建、执行、部署 → 构建工具 → Maven → 运行程序**，确认 **JRE** 跟目标模块要求一致。项目 SDK 已对齐时，可以选择 **使用项目 SDK**。Maven 主设置里同时确认 Maven 路径和团队提供的 `settings.xml`，再重新导入项目。

<figure class="environment-figure">
  <button type="button" data-image-preview aria-label="预览 IDEA Maven 运行程序的 JRE 选项" class="environment-image-button">
    <img src="/images/guide/environment/idea-maven-runner.webp" width="534" height="169" loading="lazy" decoding="async" alt="IntelliJ IDEA Maven 运行程序设置实拍，JRE 下拉框使用项目 SDK Java 8">
    <span class="environment-preview-label" aria-hidden="true">放大预览</span>
  </button>
  <figcaption>IDEA Maven Runner 实拍。检查 <strong>JRE</strong> 是否指向项目所需的 JDK。本机路径已遮盖。</figcaption>
</figure>

**终端执行的 JDK。** 执行 `java -version` 和 `mvn -v`。看 `mvn -v` 的 **Java version**，确认命令行 Maven 也在用预期 JDK。IDEA 正常、终端编译失败时，优先检查 `JAVA_HOME` 和 `PATH`，切换后新开终端再验证。

### 导入依赖并选联调环境 {#java-profile}

1. **只验证目标模块的依赖。** 在 Maven 聚合工程根目录执行 `mvn -pl demo-service -am -DskipTests compile`，其中 `demo-service` 要换成真实的相对模块路径。父 POM 或内部依赖找不到时，先核对 Maven 设置文件和制品库权限。
2. **选择联调环境。** 找到目标模块的启动类。在支持这套配置的服务中，从 `src/main/resources/bootstrap.yml` 确认 `PROFILES_ACTIVE`、`NACOS_CONFIG_NAMESPACE` 和 `NACOS_DISCOVERY_NAMESPACE` 等字段的读取方式，使用团队提供的值填到 IDEA 的运行配置中。
3. **从日志验收。** 启动后核对生效的 Profile、配置中心和注册发现是否指向同一套联调环境，再验证一个已知接口。环境变量和配置分层见[配置分层与多环境](/backend/standards/25-config-layering)。

## VS Code 与扩展 {#editor}

### 同步团队配置 {#editor-sync}

先预览合并结果。确认后执行第二条命令，将团队设置合并到本机。

```bash
npx @agile-team/vscode-config install --editor vscode --mode merge --dry-run
npx @agile-team/vscode-config install --editor vscode --mode merge
```

团队配置将 Windows 的默认终端设为 Git Bash。若 Git 安装目录与截图不同，在用户设置中把 Git Bash 的 `path` 指向本机的 `bash.exe`。重新打开一个集成终端，执行 `git --version`、`node --version` 和 `pnpm --version`。如果与外部终端显示的版本不同，先看 VS Code 当前使用的终端配置和 PATH。

<figure class="environment-figure">
  <button type="button" data-image-preview aria-label="预览 VS Code 的 Git Bash 配置截图" class="environment-image-button">
    <img src="/images/guide/environment/vscode-git-bash-settings.webp" width="1018" height="498" loading="lazy" decoding="async" alt="VS Code 的 settings.json 中配置 Git Bash 路径并将其设为 Windows 默认终端">
    <span class="environment-preview-label" aria-hidden="true">放大预览</span>
  </button>
  <figcaption>团队默认配置实拍。修改 <code>path</code> 可匹配本机安装位置，<code>defaultProfile.windows</code> 选择默认终端。</figcaption>
</figure>

### 云桌面离线安装扩展 {#editor-offline}

在仓库有 `.vscode/extensions.json` 时，先核对项目推荐的扩展。云桌面可从团队取得对应的 `.vsix` 文件，在 VS Code 命令面板搜索 **从 VSIX 安装**，选择本地文件。安装后打开项目文件，确认语言服务或项目指定的格式化工具已生效。批量安装可按[离线工具说明](/views/ecosystem/toolchain)指定扩展目录。

<figure class="environment-figure">
  <button type="button" data-image-preview aria-label="预览 VS Code 离线安装入口截图" class="environment-image-button">
    <img src="/images/guide/environment/vscode-vsix.webp" width="600" height="90" loading="lazy" decoding="async" alt="VS Code 命令面板中搜索 VSIX 后显示从 VSIX 安装">
    <span class="environment-preview-label" aria-hidden="true">放大预览</span>
  </button>
  <figcaption>VS Code 命令面板中的 VSIX 安装入口实拍。</figcaption>
</figure>

## 配置完成后验证 {#verify}

- **创建前**。所需工具在实际开发终端可运行，已确认项目模板或现有仓库来源，以及安装依赖所需的权限。
- **前端**。终端版本符合清单，锁定依赖安装成功。页面能打开，第一个业务请求命中预期环境或 Mock。涉及宿主时，再核对登录上下文与返回路径。
- **Java**。IDEA 和终端的 Maven 使用预期 JDK，目标模块编译成功，启动日志和接口返回符合本次联调环境。
- **编辑器**。集成终端使用预期版本，必要扩展已启用，项目文件可由仓库约定的工具检查或格式化。

接下来可以[初始化新项目](./getting-started#new-project)，或[接手现有工程](./getting-started#take-over)。

<style scoped>
.environment-paths {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-block: 18px;
}

.environment-path {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
  padding: 16px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-2);
  font-size: 14px;
  line-height: 1.65;
  text-decoration: none;
}

.environment-path strong {
  color: var(--vp-c-text-1);
  font-size: 16px;
  font-weight: 700;
}

.environment-path:hover {
  border-color: var(--vp-c-brand-1);
  color: var(--vp-c-text-2);
}

.environment-path-action {
  margin-top: auto;
  padding-top: 6px;
  color: var(--vp-c-brand-1);
  font-weight: 650;
}

.environment-path:hover .environment-path-action {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.environment-figure {
  width: min(100%, 48rem);
  margin: 1.25rem 0 1.5rem;
}

.environment-image-button {
  position: relative;
  display: block;
  max-width: 100%;
  border: 1px solid var(--vp-c-divider);
  border-radius: 9px;
  overflow: hidden;
}

.environment-image-button img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 0;
}

.environment-preview-label {
  position: absolute;
  inset-inline-end: 8px;
  inset-block-start: 8px;
  padding: 3px 8px;
  border-radius: 5px;
  background: rgb(19 16 30 / 90%);
  color: #fff;
  font-size: 12px;
}

.environment-figure figcaption {
  margin-top: 0.5rem;
  color: var(--vp-c-text-2);
  font-size: 0.8125rem;
  line-height: 1.6;
}

@media (max-width: 640px) {
  .environment-paths {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
