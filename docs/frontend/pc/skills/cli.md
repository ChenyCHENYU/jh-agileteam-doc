---
description: 在目标 PC 项目中预览 Kit 初始化、更新和清理，检查环境与页面规范。
---

# wl-skills-kit 工具

`@agile-team/wl-skills-kit` <NpmVersion pkg="@agile-team/wl-skills-kit" fallback="2.33.4" /> 用于已经存在的 PC 管理端工程。新建项目请先使用[金恒脚手架](/scaffold/)，再检查模板已经接入哪些开发工具。

本页示例使用项目安装的 CLI。在目标工程根目录运行 `pnpm exec wl-skills --help` 查看可用命令，检查具体参数可在子命令后加 `--help`。

## 命令速查

| 命令 | 用途 |
|------|------|
| `init`（默认） | 按选择的宿主初始化项目，默认 compact |
| `update` | 增量更新（MD5 比对，仅覆盖变化文件，保护 reports/） |
| `check` | 环境预检（Node / 工具链 / MCP / manifest） |
| `diff` | 对比已安装文件与最新 kit 版本差异 |
| `validate` | 静态校验页面完整性 + AST 语义级 K1~K22（CI 卡门；v2.18.0 前为 R1~R19，豁免配置新旧前缀等价） |
| `validate-page` | 单页 / 指定目录校验 |
| `fix` | 确定性机械修复（幂等安全，如缺 `render-type`、`::v-deep`→`:deep()`） |
| `doctor-ui` | 检查 wl-skills-ui 接入完整性 |
| `export` | 导出菜单/字典/权限基线为 xlsx |
| `clean` | 预览或清理本包管理的开发资产 |
| `mock-clean` | 清理 mock 文件（按域或全量，保留 `_utils.ts`） |
| `contract` | 前后端 API 契约（profile / init / validate / compare / render） |
| `component` | 标准业务组件治理（list / check / ensure，含写锁与去重） |
| `standard-env` | 环境标准化（scan / plan / apply / verify，`env` 为其兼容别名） |
| `template` | 模板检索与治理（search / extract / validate / audit / diff，落盘需显式 `confirmWrite`） |
| `snapshot` | 项目快照 / Page Blueprint（按页隔离、默认脱敏、fingerprint 防内容漂移，`wls_project_snapshot` 同源） |
| `scenario` | 场景模板（validate / render / extract / verify / from-spec，wl-scenario JSON 确定性渲染 + W1 字节级防漂移） |
| `task` | 任务判定并登记计划（记录 runId，未执行不冒充已跑） |
| `route` / `explain` | 只读任务路由与解释（匹配/歧义/缺口/不适用/缺上下文） |
| `status` | 查看同 runId 实际执行、验证状态、检查范围与过期证据 |
| `doctor-host` | 静态宿主入口诊断（不声称宿主已加载） |
| `protocol` | 公开集成协议（describe 能力清单 / request 统一判定，JSON 信封） |

> 全局安装后也可直接用 `wl-skills` 命令（如 `wl-skills update`）。

## init（默认）

尚未安装依赖时参考[首次接入](./#快速开始)。已安装的项目，先用实际编辑器标识预览文件变更。

```bash
pnpm exec wl-skills init --hosts codex --dry-run
```

确认目标目录与预览清单后，再运行 `pnpm exec wl-skills init --hosts codex`。默认 `compact` 从已安装的包读取规则。确需复制参考资料时，使用 `--integration expanded` 重新预览。

## update

项目批准升级后，先按依赖管理流程更新包和锁文件。用升级后的本地 CLI 查看受管文件差异。

```bash
pnpm exec wl-skills diff
pnpm exec wl-skills update --dry-run
```

核对变更后执行 `pnpm exec wl-skills update`，再做环境预检和页面复验。

## check

环境预检 — 新成员接手项目的第一步。

```bash
pnpm exec wl-skills check
```

检查 Node 版本、工具链、MCP 配置、manifest 和工程化配置。

## validate / validate-page

静态校验页面文件完整性（4 文件、AGGrid、cid、mock、api.md），含 AST 语义级 K1~K22 检测（v2.18.0 前编号为 R1~R19，豁免配置新旧前缀等价兼容）。v2.20.2/v2.20.4 新增两类生成期阻断：**长工作台滚动裁切**与**分栏表格高度链断裂**。K13 圈复杂度、K15 分页边界、K16 运行时边界默认执行；K14 类型错误需 `--typecheck` 开启；K17 表单仅必填开关按实际绑定逐项判断；K18 表单校验库版本检查；K19 弹窗内 AG Grid 必须用 `v-if` 延迟挂载（防零高度渲染）。v2.18.2 起 `validate --pre-commit` 修正共享模块/非页面 staged 提交的误报：无可校验页面时明确跳过，全量 validate 语义不变。

```bash
pnpm exec wl-skills validate                      # 全量校验
pnpm exec wl-skills validate --typecheck --strict # 含类型检查（CI / 发版前）
pnpm exec wl-skills validate-page src/views/mdata/model/mdata-model-config
```

## fix

确定性机械修复 — 对幂等、零语义判断的偏差做自动修复（缺 `render-type`、`::v-deep`→`:deep()`、行尾空白、文件末尾换行等），AI 只处理需语义判断的部分。

```bash
pnpm exec wl-skills fix src/views/orders --dry-run
```

## doctor-ui

检查 `wl-skills-ui` 是否真正接入（tokens、styles、`installCommonPreset()`）。

```bash
pnpm exec wl-skills doctor-ui
```

## export

导出菜单 / 字典 / 权限基线为 xlsx，用于交付和归档。

```bash
pnpm exec wl-skills export
```

## clean

仅在需要移除 Kit 管理的开发资产时使用。日常构建直接执行项目已有的构建脚本。

```bash
pnpm exec wl-skills clean --dry-run
```

逐项核对清单与本地修改。清理不会回退已生成的业务代码。删除 Mock 数据是独立操作，请先确认使用范围。

## Manifest 清单文件

默认模式在 `.wl-skills/state/kit/` 下记录项目状态。旧工程可能保留 `.wl-skills-manifest.json`。先用本地 `check` 和 `diff` 查看状态，避免手动移除升级需要的记录。

## 安装行为说明

| 操作 | 变更范围 |
| --- | --- |
| 安装或升级开发依赖 | 由项目包管理器处理依赖声明、锁文件和本地依赖。 |
| 初始化或更新 Kit | 写入受管入口、配置和状态。具体路径以所选宿主和集成模式的预览为准。 |
| 生成或修复业务代码 | 由单独的任务执行。生成后还要检查业务差异和运行结果。 |

## 安全路径

执行前先核对 `git status --short`，保留本地修改。涉及多个项目时，分别进入目标仓库预览，防止在父目录创建公共配置。

## 更新策略

参照[更新预览](#update)处理受管文件。若已有定制规则或旧版入口，先核对差异归属，再决定如何保留项目约定。

## 前置依赖

下表为已有平台项目的配置示例，按目标工程使用的组件和功能核对。

### 核心依赖

| 包名 | 用途 | 说明 |
|------|------|------|
| `vue` | 框架 | 按模板核对 |
| `vue-router` | 路由 | 按模板核对 |
| `element-plus` | UI 组件 | 按模板核对 |
| `@jhlc/common-core` | 平台核心 | 同平台项目一定有 |
| `lodash-es` | debounce 防连点 | 易遗漏：必须是 `lodash-es` 而非 `lodash` |
| `xlsx` | 导出/导入功能 | 仅有此功能时需要 |

### 开发依赖

仅适用于采用 `vite-plugin-mock` 且缺少以下依赖的工程。已有 Mock 方案时沿用仓库现有配置。

```bash
pnpm add -D mockjs vite-plugin-mock
```

### Vite 配置

```typescript
import { viteMockServe } from "vite-plugin-mock";

export default defineConfig(({ command }) => ({
  plugins: [
    viteMockServe({
      mockPath: "./mock",
      enable: command === "serve",
    }),
  ],
}));
```
