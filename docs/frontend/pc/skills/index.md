---
description: 在 PC 管理端接入 wl-skills-kit，按任务检查页面、组件、接口契约和平台配置。
---

# PC 前端 Skills {#前端-skills-概述}

`@agile-team/wl-skills-kit` <NpmVersion pkg="@agile-team/wl-skills-kit" fallback="2.33.4" /> 用于 PC Vue 3 管理端。它能把原型和接口约定转成页面实现，也能检查已有代码。移动端请查 [H5 项目约定](/frontend/mobile-h5/skills) 或 [uniApp 基座接入](/frontend/mobile-uniapp/quick-access)。

## 快速开始

进入目标 PC 工程根目录，确认使用 Node.js 22 或以上版本。已安装 Kit 的项目直接检查现状，保留仓库里的依赖和宿主配置。

```bash
pnpm exec wl-skills check
pnpm exec wl-skills protocol describe
```

::: details 新项目尚未接入时，如何预览和初始化？

先向技术经理确认工程需要接入 Kit。以下以 pnpm 和 Codex 为例，在**单个 PC 项目**中运行，别在多项目父目录执行。第一步会写入开发依赖和锁文件，第二步仅预览初始化将修改的文件。

```bash
pnpm add -D -E @agile-team/wl-skills-kit
pnpm exec wl-skills init --hosts codex --dry-run
```

核对预览中的宿主、入口和目标路径，再执行初始化并检查变更。

```bash
pnpm exec wl-skills init --hosts codex
pnpm exec wl-skills check
git diff --stat
git status --short
```

:::

### 检查一页订单列表

把示例目录换成实际页面目录，给本次任务分配独立的 `run-id`。读取任务返回的规则，完成修改后在同一目录复扫，用同一标识查看检查记录。

```bash
pnpm exec wl-skills task "审计订单列表的筛选与分页" --target src/views/orders --run-id orders-filter-01 --json
pnpm exec wl-skills validate src/views/orders --run-id orders-filter-01 --json
pnpm exec wl-skills status --run-id orders-filter-01 --json
```

执行记录能说明哪些工程检查已经运行。筛选条件、翻页和重置的实际行为还要按[订单筛选用例](/views/guide/testing#execution)验证。

## 包含什么

| 当前任务 | 查阅 |
| --- | --- |
| 从需求或原型生成页面 | [需求与接口设计](/views/guide/detailed-design) · [接口契约](./api-contract) · [页面生成](./page-codegen) |
| 查找可复用的控件 | [PC 组件目录](/ui-components/) · [平台组件规范](/frontend/pc/13-platform-components) |
| 检查已有页面 | [规范审计](./convention-audit) · [修复规则](./code-fix) |
| 核对菜单、数据字典或权限 | [菜单](./menu-sync) · [字典](./dict-sync) · [权限](./permission-sync) |

## 导入后的项目结构

默认 `compact` 模式只在仓库保存所选宿主入口和 `.wl-skills/state/kit/` 状态。规则、模板和 Skill 从本地安装的包按需读取。存量工程可能保留完整的 `.wl-skills/` 目录，升级前先核对项目现用模式。

## 技术栈

下表是已有 PC 工程的一种配置，具体以目标项目的依赖和同类页面为准。

| 层面     | 技术                                           |
| -------- | ---------------------------------------------- |
| 框架     | Vue 3 + Vite + TypeScript                    |
| UI       | Element Plus + @jhlc/jh-ui + @jhlc/common-core |
| 状态     | Pinia                                          |
| 样式     | Windi CSS + SCSS                               |
| 架构     | Module Federation 子应用                       |
| 页面模式 | AbstractPageQueryHook 配置化驱动               |

## 多编辑器支持 {#多编辑器支持-10-种}

`--hosts` 选择实际使用的编辑器。先运行 `pnpm exec wl-skills init --help` 核对本地版本支持的宿主，再用 `--dry-run` 预览。需要 MCP 时按项目约定额外配置 `--mcp`。打开编辑器后，用上面的页面任务确认规则是否被加载。

## 常用 Skill 速览 {#_13-个-skill-速览}

| #  | Skill              | 触发关键词                           | 用途                                   |
| -- | ------------------ | ------------------------------------ | -------------------------------------- |
| ①  | prototype-scan     | 扫描原型 / 口述需求 / 页面清单       | 原型 / 截图 / 口述 → page-spec JSON（原型线） |
| ②  | spec-doc-parse     | 解析说明书 / 规范文档转页面 / IPO    | 标准说明书 → page-spec JSON（规范线）  |
| ③  | business-doc-extract | 语义级触发（不依赖固定关键词）       | 原型/详设/字段资料 → 结构化业务文档    |
| ④  | api-contract       | 接口约定 / api.md / 字段定义         | 生成接口约定文档（前后端零成本对齐）   |
| ⑤  | page-codegen       | 生成页面 / 帮我生成 / 代码生成       | 生成 4 文件 + Mock + 菜单注册          |
| ⑥  | convention-audit   | 规范审计 / 代码审计 / 项目体检       | 14 条规范扫描 + 双报告（AUDIT_AI + AUDIT_HUMAN） |
| ⑦  | template-extract   | 提取模板 / 沉淀模板 / 模板贡献       | 从标杆页面提取领域专属模板             |
| ⑧  | menu-sync          | 创建菜单 / 同步菜单 / 补菜单         | 菜单数据同步到后端（MCP 驱动）         |
| ⑨  | dict-sync          | 同步字典 / 创建字典 / 刷新字典基线   | 字典基线同步（pull / push / audit）    |
| ⑩  | permission-sync    | 权限同步 / 角色授权 / 挂动作         | 角色管理 + 菜单授权 + 动作挂载（MCP 驱动） |
| ⑪  | code-fix           | 自动修复 / 整改偏差 / 规范整改       | 受控自动修复 🟡/🟢 等级偏差 + 强制复扫 |
| ⑫  | standard-env-config| 切环境 / baseURL 标准化 / 客户迁移   | 环境扫描 → dry-run → apply → verify（MCP 驱动） |
| ⑬  | status-column-audit| 字典列 Tag 化 / 状态列审计           | 存量列表页字典列纯文本 → 文案语义自动判色 Tag（审计 → `--fix` 自动转换 → `--init-bridge` 一键桥接 `renderAutoTagByLabel`，v2.17.0） |

### 双线路由机制（v2.0+）

```
原型线：Axure / 截图 / 口述 → prototype-scan → page-spec JSON
规范线：标准说明书 / IPO 表  → spec-doc-parse → page-spec JSON
                                                    ↓
                                    两线汇聚到同一份 page-spec
                                                    ↓
                              api-contract → page-codegen → convention-audit → sync/ops
```

> AI 根据输入自动判断走哪条线：路径含 `docs/spec/` 或文档含功能编码/IPO 表走规范线，其余走原型线。

---

## 常用 MCP 工具 {#_34-个-mcp-tools-权威清单}

以项目的 `pnpm exec wl-skills protocol describe` 输出为准。涉及写入时先查询并预览变更，按项目授权流程确认后再执行。

| 类别 | Tool | 能力 | 关联 Skill |
|------|------|------|----------|
| 菜单 | `wls_menu_query` | 查询完整菜单树 | menu-sync 前置 |
| 菜单 | `wls_menu_upsert` | 批量新增/更新菜单 | menu-sync 执行 |
| 菜单 | `wls_menu_delete` | 删除菜单 | menu-sync |
| 菜单 | `wls_menu_sync_from_report` | 从报告文件确定性同步菜单 | menu-sync |
| 字典 | `wls_dict_query` | 查询字典模块 | dict-sync 前置 |
| 字典 | `wls_dict_upsert` | 新增/更新字典 | dict-sync 执行 |
| 字典 | `wls_dict_bootstrap` | 字典基线自举 | dict-sync |
| 权限 | `wls_role_query` | 查询角色列表 | permission-sync |
| 权限 | `wls_role_upsert` | 批量新增角色（按 code 去重） | permission-sync |
| 权限 | `wls_assignable_menus_query` | 查询全量可授权菜单 | permission-sync |
| 权限 | `wls_role_assign_menus` | 给角色批量分配菜单（全量覆盖） | permission-sync |
| 权限 | `wls_action_query` | 查询页面下的动作（type=A） | permission-sync |
| 权限 | `wls_action_upsert` | 批量新增动作（按 permission 去重） | permission-sync |
| 项目感知 | `wls_code_scan` | 扫描页面目录和文件完整性 | convention-audit 前置 |
| 项目感知 | `wls_route_check` | 检查页面是否在路由中可发现 | page-codegen 后置 |
| 项目感知 | `wls_validate_page` | 校验页面 AGGrid/cid/api.md/mock/操作列等 | convention-audit |
| 项目感知 | `wls_doctor_ui` | 检查 wl-skills-ui tokens/styles/preset/runtime 接入 | 全局 |
| 项目感知 | `wls_git_log_extract` | 提取近期 Git 提交摘要 | changelog-gen |
| 项目感知 | `wls_domain_query` | 查询业务域清单 | 通用 |
| 项目感知 | `wls_project_snapshot` | 项目快照 / Page Blueprint（按页隔离、默认脱敏、fingerprint 防漂移） | page-codegen / template-extract |
| 模板治理 | `wls_template_search` | 从快照检索候选页面（低 token 蓝图） | template-extract |
| 模板治理 | `wls_template_extract` | 提取页面 Blueprint（`confirmWrite` 门禁） | template-extract |
| 模板治理 | `wls_template_validate` | Blueprint 结构校验 | template-extract |
| 模板治理 | `wls_template_audit` | 模板资产审计 | template-extract |
| 模板治理 | `wls_template_diff` | Blueprint 差异比较（脱敏门禁） | template-extract |
| 环境标准化 | `wls_standard_env_scan` | 环境配置扫描 | standard-env-config |
| 环境标准化 | `wls_standard_env_apply` | 环境配置应用（受控） | standard-env-config |
| 环境标准化 | `wls_standard_env_verify` | 环境配置验证 | standard-env-config |
| 任务观测 | `wls_task` | 任务判定并登记计划（记录 runId，未执行不冒充已跑） | 跨 Skill 通用 |
| 任务观测 | `wls_route` | 只读任务路由（匹配/基础规范/歧义/缺口/不适用/缺上下文） | 跨 Skill 通用 |
| 任务观测 | `wls_explain` | 只读解释候选 Skill、适用规则与缺口建议 | 跨 Skill 通用 |
| 任务观测 | `wls_status` | 查看实际执行、验证状态、检查范围与过期证据 | 跨 Skill 通用 |
| 任务观测 | `wls_doctor_host` | 静态宿主入口诊断（不声称宿主已加载） | 全局 |
| 通知 | `wls_audit_report_push` | 推送审计报告到飞书 webhook（可选） | convention-audit |

> **整体效果**：菜单/权限同步 token 节省约 **87%**；操作时间压缩 **15-20 倍**；人工点击次数 → **0**。

---

## 表单校验与"仅必填"快速填写（v2.16.x）

v2.16.1 起新增统一表单能力，支持大表单中混合必填/非必填字段的"仅必填"模式切换：

| 接入形态 | API / 属性 | 适用场景 |
|---------|-----------|---------|
| 弹窗表单 | `show-required-toggle` | c_formModal prop |
| 分区表单 | `show-required-filter` | c_formSections prop |
| 普通 BaseForm | `useFormRequiredOnly` composable | 页面内表单 |
| 多 Tab 子表单 | 按实际绑定逐项控制 | 复杂表单 |

**配套审计规则（v2.18.0 起编号命名空间与 wl-skills-ui 解耦，R 前缀更名为 K 前缀；存量豁免配置新旧前缀等价兼容）**：
- **K17**（原 R17）：表单仅必填开关按每个实际绑定逐项判断（弹窗/独立页面/分区表单全覆盖）
- **K18**（原 R18）：表单校验库 `@robot-admin/form-validate@^3.4.1` 版本范围检查（缺失依赖/废弃拆包/Naive API 误用/通用规则重复手写）
- **K19**（原 R19）：弹窗内 AG Grid 必须用 `v-if` 延迟挂载（防止弹窗动画期间初始化导致零高度渲染）

**其他确定性门禁（v2.16.5–v2.16.6）**：
- **D3**：字典字段绑定门禁，逐字段核对 `dict/dictCode/logicValue`，缺失或错绑给确定性错误
- **S7**：进阶查询（lookupFlows）门禁，查询操作必须唯一、回填来源/目标字段必须覆盖

---

## 伴生工程

- 后端 Skills：[wl-skills-bd](/backend/skills/)（契约驱动代码生成 + 数据库事实源治理）
- 测试工程：[wl-skills-test](/views/testing/)（用例、执行证据和测试门禁）
- 视觉一致性：[wl-skills-ui](/views/styling/wl-skills-ui)
- 产品设计：[wl-skills-design](/views/ai-workflow/design-skills)
- 后端使用指南：[后端 Skills 使用指南](/backend/skills/usage-guide)
