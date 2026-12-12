---
description: "前端工程体系快速开始：环境准备、脚手架创建项目到首次启动的完整流程。"
---

<!-- 组件已自动导入，无需手动 import -->

# 快速开始

新建 PC 或 H5 项目先用[工程脚手架](/scaffold/create)生成工程。接手已有工程，先确认目标分支和联调环境，再进入仓库根目录。移动基座由平台团队提供，按[基座接入指南](/frontend/mobile-uniapp/quick-access)操作。

<AuthorTag :authors="['ZhuXiang','CHENY','ZhongYu','XuQingYu','MaJiaRui']" />


## 环境准备

### 必需工具

在业务工程根目录核对 `.nvmrc`、`package.json` 的 `engines`、`packageManager` 和 `scripts`。新 PC 与 H5 模板使用 Node.js `^22.13.0 || ^24.0.0`，推荐 24，包管理器指定 `pnpm@11.8.0`。存量工程依照目标分支的声明，尤其留意使用 pnpm 10 的项目。

### 推荐工具

团队编辑器、终端和 Git 配置见[开发环境](/views/guide/environment)。已有编辑器设置可先看[同步预览](./installation)，确认差异再合并。

## 安装依赖

### 安装 pnpm

用团队提供的安装方式准备项目声明的 pnpm 版本。切换工程时，重新在该工程终端核对版本。安装失败先查版本与包源，保留仓库的锁文件。

### 验证安装

```bash
node --version
pnpm --version
git --version
pnpm config get registry
```

PC 端再运行 `pnpm config get '@jhlc:registry'`。平台组件走私有 scope，定制的 `element-plus` 还要求默认源能解析企业包。H5 使用本仓库配置。

<a id="方式一-云桌面环境"></a>
<a id="方式二-内网环境"></a>
<a id="个人设置方式"></a>

### 包源与凭据

| 现象 | 处理 |
| --- | --- |
| 云桌面、内网或 VPN 下包源不可达 | 按项目组提供的信息核对网络、域名解析和企业证书信任链。 |
| 安装返回 401 / 403 | 确认对应源的账号与授权，使用用户级凭据或 CI 密钥。仓库 `.npmrc` 仅保留团队约定的非敏感配置和变量引用。 |
| 定制包返回 404 | 查默认源是否提供锁定版本，再核对私有 scope 和访问权限。 |
| 锁文件与清单不符 | 先核对分支及 pnpm 版本。确实调整依赖时，单独评审清单和锁文件差异。 |

已有 `pnpm-lock.yaml` 时运行以下命令。新生成工程确实没有锁文件时，用 `pnpm install` 建立首份锁文件，再核对差异。

```bash
pnpm install --frozen-lockfile
```

## 启动项目

在项目根目录运行 `pnpm dev`，按终端输出打开本地地址。PC 端验证公共模块能加载、当前账号能进业务菜单。H5 默认打开本地演示，检查页面切换和 Mock 请求。需要接入宿主时，按[移动 H5 环境配置](../mobile-h5/#环境配置)选择预设。

## 常用命令

| 目标 | 新建 PC 业务工程 | Robot H5 |
| --- | --- | --- |
| 调试 | `pnpm dev`，本地后端用 `pnpm dev:local` | `pnpm dev`，基座 SIT 联调用 `pnpm dev:integrated` |
| 检查 | `pnpm check` | `pnpm type-check`、`pnpm lint:check` |
| 构建 | `pnpm build` 使用 DEV，SIT 用 `pnpm build:sit`，生产用 `pnpm build:prd` | `pnpm build:h5 --profile standalone` 或 `pnpm build:h5 --profile integrated`，环境按发布分支决定 |

提交前检查实际脚本及构建产物的目标环境。H5 可核对 `dist/env.json` 中的 `build.environment` 和 `runtime.profile`。

## 下一步

- [PC 架构设计](../pc/architecture) · [平台组件](../pc/components/base-table) · [样式方案](/views/styling/)
- [H5 路由与菜单](../mobile-h5/route-register) · [H5 项目内置 Skill](../mobile-h5/skills)

## 遇到问题？

先查[疑难杂症](/views/troubleshooting/)。反馈时附端型、分支、运行命令、脱敏报错和复现步骤。

## 参与贡献

提交、评审与合并操作见[贡献指南](./contributing)。
