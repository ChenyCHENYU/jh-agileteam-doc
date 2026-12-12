---
description: "wl-skills-test 使用指南：安装配置与三类测试 Skill 的调用方式。"
---

# 测试 Skills 使用指南

<AuthorTag author="ChangXing" />

> `@agile-team/wl-skills-test`（<NpmVersion pkg="@agile-team/wl-skills-test" fallback="0.34.1" />）— 从安装到日常使用的完整指南。

---

## 安装与初始化

在实际目标仓库使用项目已安装的执行器。新项目先按[快速上手](./quick-start)准备开发依赖，已有项目直接核对宿主入口。

```bash
npx --no-install wl-skills-test doctor
npx --no-install wl-skills-test doctor-host --host codex --json
```

默认 `compact` 模式将规范和技能正文保留在包内，项目中只放所选宿主的入口及安装记录。按实际编辑器替换 `codex`。入口诊断通过后，在一次真实任务中核对工具判定和检查结果。

## 工作流 A：从需求文档生成测试方案和用例

适用场景：需求评审后，快速输出测试方案和用例。

```
1. 需求文档 → test-plan-generator → 测试方案.md（7 章）
2. 需求文档 → test-scenario-analyzer → 业务场景清单（10 类）
3. 场景清单 → test-case-generator → 测试用例（P0~P3）
4. 测试用例 → test-case-reviewer → 评审报告
```

在 AI 编辑器中说：
- "生成测试方案" → 触发 test-plan-generator
- "分析业务场景" → 触发 test-scenario-analyzer
- "生成测试用例" → 触发 test-case-generator
- "评审测试用例" → 触发 test-case-reviewer

---

## 工作流 B：从契约自动生成用例（契约驱动）

按需选一条生成命令。核对契约路径和输出文件，避免覆盖已有用例。

```bash
# 生成测试用例 Markdown
npx --no-install wl-skills-test run-gen --contract ./wl-contract.json

# 生成 Playwright 脚本
npx --no-install wl-skills-test run-gen --contract ./page-spec.json --type playwright --output ./tests/orders.spec.js

# 生成 JMeter jmx 脚本
npx --no-install wl-skills-test run-gen --contract ./wl-contract.json --type jmeter --output ./perf-test.jmx
```

| 契约来源 | 格式 | 自动生成 |
|---------|------|---------|
| kit | `wl-api-contract.json` | CRUD 用例矩阵 + 权限 + 必填校验 |
| bd | `wl-contract.json` | 5 标准操作 + customOperations + 必填 |
| kit | `page-spec.json` | 页面 CRUD 推断 + Playwright 选择器 |

---

## 工作流 C：冒烟测试执行

按改动范围选出冒烟用例。执行前确认请求目标、测试账号和清理方式。以下命令分别对应两类资产，按需选择。

**接口测试。** 例子假定本机 8080 端口运行隔离测试服务，数据库允许写入和清理。`run-api` 可能实际新增、修改或删除数据。已有登录认证时使用项目配置的测试档案。

```bash
npx --no-install wl-skills-test run-api --contract ./wl-contract.json --base-url http://localhost:8080
```

在 `test-reports/api-报告.md` 和 `api-result.json` 中核对断言、跳过项以及创建、清理和复验结果。

**页面测试。** 核对 `./tests/` 内脚本依赖、目标地址和登录态。目录中应仅含本轮计划执行的脚本，运行后查看失败步骤和跳过原因。

```bash
npx --no-install wl-skills-test run-playwright --test-dir ./tests/
```

压测单独按[性能测试方案](./performance)执行。确认压测窗口与负载后，使用 `run-jmeter --jmx ./perf-test.jmx` 读取已核定的 JMX 配置。

## 工作流 D：测试代码审计与修复

适用场景：检查已有测试代码的质量问题。

```bash
# 审计测试代码（T1-T25 确定性规则）
npx --no-install wl-skills-test audit --target ./tests/

# 预览拟修改的脚本和规则（F1-F6）
npx --no-install wl-skills-test fix --target ./tests/ --dry-run
```

| 修复项 | 说明 |
|--------|------|
| F1 | `::v-deep` → `:deep()` |
| F2 | 补齐 `beforeEach` 模板 |
| F3 | `waitForTimeout` → `waitForSelector` |
| F4 | 硬编码 URL → `BASE_URL` 环境变量 |
| F5 | 补齐 `afterEach` 数据清理 |
| F6 | 测试名规范化（加 should 前缀） |

### 示例（示意）：一轮审计 + 修复的典型输出

```text
$ wl-skills-test audit --target ./tests/
audit: 12 files scanned
  ✗ T2  hardcoded-url     tests/login.spec.ts:8     "https://api.example.com"
  ✗ T12 hard-wait         tests/order.spec.ts:41     waitForTimeout(3000)
  ⚠ F6  test-name         tests/smoke.spec.ts:15     缺少 should 前缀
summary: 2 error / 1 warning

# 确认预览后执行写入，再检查差异和复扫结果
$ wl-skills-test fix --target ./tests/
fix: F3 修复 order.spec.ts:41（waitForTimeout → waitForSelector）
fix: F4 修复 login.spec.ts:8（URL → BASE_URL）
fix: F6 规范化 1 个测试名
复扫: 0 error / 0 warning ✅
```

> 输出为示意格式，实际以命令执行结果为准。error 未清零不进入合入。

---

## 工作流 E：DI 质量门（CI 集成）

示例假设本轮实际执行 150 条，`round-results.json` 是各轮执行摘要组成的数组。将 `150` 替换为各轮 `total - skipped` 之和。`defects.json` 是同一范围内的缺陷数组。

```bash
npx --no-install wl-skills-test gate --defects ./defects.json --cases 150 --round-results ./round-results.json
```

检查密度、致命和严重缺陷关闭状态、最差模块收敛情况及实际执行证据。[计算示例和阻断原因](./metrics)

## MCP 工具（23 个）

| 工具 | 用途 |
|------|------|
| `wls_test_task` | 任务技能路由/约束/缺口与可观测回执（task 仅登记计划；route/explain/status/doctor-host 只读，v0.27 起） |
| `wls_test_standards` | 查询测试规范 |
| `wls_test_contract_read` | 读取 kit/bd 契约 |
| `wls_test_case_generate` | 生成测试用例（`granularity: "field"` 支持字段级细粒度） |
| `wls_test_smoke_select` | 筛选冒烟套件 |
| `wls_test_env_check` | 校验环境连通性 |
| `wls_test_quality_analyze` | DI 质量评估 |
| `wls_test_jmeter_validate` | 校验 JMeter jmx |
| `wls_test_audit` | 审计测试代码（T1-T25） |
| `wls_test_fix` | 自动修复反模式 |
| `wls_test_run_api` | 执行深度 API 测试（DAG + 四层断言 + 负例 + 契约漂移） |
| `wls_test_run_playwright` | 执行 Playwright |
| `wls_test_run_jmeter` | 执行 JMeter |
| `wls_test_e2e_generate` | 从 page-spec 生成 7 层 project 编排 E2E 工程（含工位/子表页签模板） |
| `wls_test_report_generate` | 聚合 test-reports/ 生成规范报告 + 上线判定（`--trend` 趋势） |
| `wls_test_e2e_check` | 对任意 E2E 工程独立执行归属闭环 + 静态安全扫描（CI 卡门） |
| `wls_test_dict_sync` | 拉取系统字典归一化为 dict.json（三形态自动识别） |
| `wls_test_gate` | 一键聚合质量门（审计 + e2e-check + 冒烟 + DI + 性能基线） |
| `wls_test_gen_contract` | OpenAPI/Swagger → 契约转换（v2/v3、basePath 拼接、响应/查询模型导入，紧凑输出） |
| `wls_test_contract_diff` | 契约变更影响面：操作/字段级变更 + 受影响用例清单（内容哈希精确到条） |
| `wls_test_sit_templates` | 读取 SIT Excel 模板目录、版式保留范围与严格输入 Schema；不写文件（v0.34 起） |
| `wls_test_sit_generate` | 在明确指定的新目录生成 SIT 原版式 Excel、方案和报告；不覆盖既有交付物，不代填执行或客户签收 |
| `wls_test_sit_verify` | 核验 SIT 交付记录（带 runId 时写本包回执）：提前一周交付、两轮全量执行和问题闭环；hash 回执/事实缺失阻断 |

---

## 五包协作

```
design(产品) → kit(前端) → ui(样式) → bd(后端) → test(测试)
                                              ↑
                              消费上游契约 → 生成用例 → 执行 → 质量评估
```

Test 可以执行 API、Playwright 和 JMeter 测试，按实际运行结果整理报告。

跨项目的 Git 钩子、构建门禁、九维 Review 与通知编排由 **[wl-skills-gate 质量门](/views/ecosystem/gate)** 统一接线——Test 的 `gate` 聚合结果（审计+E2E+冒烟+DI+性能）作为其中"测试"维度的证据源。
