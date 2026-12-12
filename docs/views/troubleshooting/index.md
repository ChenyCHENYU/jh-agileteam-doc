---
description: "疑难杂症：按场景分类收录开发过程中的高频问题与解决方案。"
---

# 疑难杂症

<AuthorTag :authors="['CHENY','ZhuXiang']" />

> 本章节收录开发过程中的高频疑难问题和解决方案，按场景分类。

---

## 环境配置

### pnpm install 卡住 / esbuild 报错

先看终端里第一条错误，区分包源、锁文件和安装脚本三类问题。在目标工程根目录执行：

```bash
node --version
pnpm --version
pnpm config get registry
pnpm config get ignore-scripts
```

| 表现 | 先查哪里 | 处理与复验 |
| --- | --- | --- |
| 401、403 或企业定制包 404 | 当前分支的 `.npmrc`、默认源和 `@jhlc` 源 | 按[包源与凭据](/frontend/quick-start/getting-started#包源与凭据)核对网络、证书及授权。 |
| `ERR_PNPM_OUTDATED_LOCKFILE` | `packageManager`、清单和锁文件是否属于同一分支 | 对齐版本后用 `pnpm install --frozen-lockfile` 验证。 |
| 提示构建脚本被忽略 | 包名、来源和仓库的 `pnpm-workspace.yaml` | 核对项目的 `allowBuilds` 与已批准依赖，按项目流程处理具体包，再验证构建。 |
| esbuild 报平台不一致 | 操作系统、CPU 架构与依赖来源 | 在目标运行环境按本仓库的锁文件安装，避免复用其他系统的依赖目录。 |

### Node 版本不匹配

先对照项目 `.nvmrc`、`package.json` 的 `engines`、`packageManager`，再比较编辑器终端和外部终端的版本。新建 PC 与 H5 模板允许 Node.js 22.13 起的 22.x 或 24.x。文档站和存量项目按各自清单核对。版本匹配后仍遇模块解析错误，继续检查报错文件的 ESM / CommonJS 格式及依赖入口。

### Git "detected dubious ownership"

用 `pwd`、`id` 和 `ls -ld . .git` 检查当前用户、仓库路径、目录归属及挂载方式。云桌面或容器中先确认挂载用户与实际仓库所有者。由维护者修正错误的归属，或在当前用户拥有的目录检出可信副本，再用 `git status` 验证。

---

## 构建部署

### VitePress 构建报错 `window is not defined`

**现象**：SSR 构建阶段使用了浏览器 API。

**解决**：组件中使用 `ClientOnly` 包裹或加 `if (typeof window !== 'undefined')` 守卫。

### 微前端子应用白屏

**现象**：Federation remote 加载后白屏，控制台报 `Shared module not available`。

**原因**：依赖版本不对齐（vue/pinia/vue-router/element-plus 版本与 public 工程不一致）。

**解决**：检查 [PC 架构设计 — 版本对齐](/frontend/pc/#版本对齐) 表，确保版本完全一致。

### 钉钉 H5 JSAPI 签名失败

**现象**：`拍照/定位` 报 `No permission to current action`。

**解决**：详见 [钉钉集成方案 — JSAPI 鉴权](/frontend/mobile-uniapp/dingtalk#第二部分-钉钉-jsapi-鉴权)。关键检查：
1. 后端签名用的 `url` 必须是前端传来的**原值**
2. SHA1 而非 SHA256
3. `nonceStr/timeStamp` 必须原样返回前端

---

## 模块联邦

### 子应用路由跳转 404

**现象**：Federation 子应用独立运行正常，嵌入 Host 后路由 404。

**解决**：子应用 `createWebHistory` 的 base 必须与 Host 注册的 module path 一致。

### Pinia/VueRouter 实例不共享

**现象**：子应用 state 不与 Host 同步。

**解决**：在 `vite.config.ts` 的 `federation` 配置中确保 `pinia` 和 `vue-router` 在 `shared` 列表中，且 `optimizeDeps.exclude` 包含它们。

---

## 低代码平台

### 快速搭建提示"编码已存在"

模型编码对应表名。如果模型已存在，可以在快速搭建页面**绑定模型**。

### 接口收集未成功

1. 检查该服务是否在 Nacos 注册成功
2. 系统字典 → 服务信息 中是否配置了该服务
3. **使用路径查询接口，不要使用服务名查询**
4. 本地开发完成后重启服务确保接口生效

### 新增子系统后菜单不可见

1. 确认角色是否有**菜单可见权限**
2. 确认子系统下是否有**子级菜单**——空系统不展示

---

## 测试

### Playwright 脚本审计报 T2 硬编码 URL

先核对报错文件、行号与规则，确认是环境地址还是固定的测试样例。项目已安装测试包时，先审计目标脚本并预览候选修复。

```bash
npx --no-install wl-skills-test audit --target tests/order.spec.ts
npx --no-install wl-skills-test fix --target tests/order.spec.ts --dry-run
```

把路径换成实际测试文件。地址按项目配置注入，检查预览差异后再决定是否改动，最后在目标环境复跑对应用例。

### JMeter 脚本加载失败

检查是否触犯了 11 条强制规则。最常见的是 `ConfigTestElement` 与 `TestPlanGui` 混用。详见 [性能测试规范](/views/testing/performance)。

---

## 五包工程

| 现象 | 根因 | 处理 |
|------|------|------|
| kit `update` 提示本地修改，不敢覆盖 | 受管文件被手工改过（真实改动，非 CRLF） | 先核对 `wl-skills diff` 和本地修改来源，只处理已确认归属本包的差异 |
| Windows 下 update 报 132 个文件变更 | `core.autocrlf` 换行符差异 | kit 按 LF 计算内容身份，升级到近期版本即不再误报 |
| `validate --pre-commit` 拦截了非页面提交 | v2.18.2 前的已知误报（共享模块/definitions 目录） | 升级 kit ≥ 2.18.2；或按 `docs/validate-exempt.md` 登记目录 |
| 手改了 scenario 生成的页面又被 CI 拦截 | W1 字节级防漂移：scenarioRef 页面禁止手改 | 改 wl-scenario JSON 后 `scenario render --confirm` 重渲染 |
| bd 安装中断后目录状态可疑 | 安装范围或版本需要核对 | 先用 `check` 和 `diff` 核查受管资产，再预览接入计划并确认需修复的内容 |
| bd `codegen apply` 报 planHash 漂移 | plan 之后契约或数据库事实源变了 | 重新 `codegen plan` 取新 planHash 再 apply |
| bd `review --module` 报未知模块 | 模块名不在 Catalog 注册 | 核对模块配置，预览登记计划，按本次哈希确认后再审查 |
| `db drift` 冒出"无主变更"列 | 有人绕过流程手工直改了库 | 核实后 `db executed` 补登记（带审批引用）；真实废弃则走文档修订 |
| test `doctor` 报 Playwright/JMeter 缺失 | 执行器环境未装或不在 PATH | 按工程锁定的 Playwright 版本和 CI 环境修复执行器，再运行 doctor |
| design `verify` 对故意保留的旧格式报错 | 规范升级后 [M] 项口径收紧 | 按 verify 输出逐项整改；确认属业务特例再反馈归口 |

---

## 调试技巧

| 场景 | 工具/方法 |
|------|---------|
| 前端 HMR 调试 | Vite dev server + Vue DevTools |
| 钉钉真机调试 | `dingtalk-h5-remote-debug`（详见[钉钉集成](/frontend/mobile-uniapp/dingtalk#第三部分-钉钉真机调试)） |
| 微前端调试 | 在 Network 查远程入口和资源响应，在 Console 查共享依赖报错 |
| 后端 API 调试 | Knife4j（OpenAPI 3）/ Apifox |
| 测试环境连通性 | `npx @agile-team/wl-skills-test doctor` |
| 后端配置排查 | 先用 `npx @agile-team/wl-skills-bd config doctor` 静态检查，获准联调目标环境时再加 `--probe` 验证连通性 |

---

## 问题反馈

如果遇到文档未覆盖的问题：
- 前端：联系前端团队
- 后端：联系后端团队
- 测试：联系测试团队
- 提交 Issue 到对应仓库
