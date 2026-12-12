---
description: "测试工程技能包 wl-skills-test 总览：功能/自动化/性能三类 Skill 与 11 条测试规范。"
---

# 测试工程技能包（wl-skills-test）

<AuthorTag author="ChangXing" />

`@agile-team/wl-skills-test` <NpmVersion pkg="@agile-team/wl-skills-test" fallback="0.34.1" /> · [npm](https://www.npmjs.com/package/@agile-team/wl-skills-test) · [源码](https://github.com/ChenyCHENYU/wl-skills-test)

## 定位

根据现有材料选择入口。只有需求文档时，先整理用例与验收条件。已有页面规格、接口契约或脚本时，可以接着生成、审计和执行。

| 我手上有 | 先做什么 | 去哪里看 |
| --- | --- | --- |
| 需求、原型 | 确认关键路径和边界，写明预期结果 | [功能测试](./functional) · [订单筛选示例](/views/guide/testing#execution) |
| 接口契约、页面规格 | 生成用例或脚本，核对真实字段与路由 | [快速上手](./quick-start) · [自动化测试](./automation) |
| 存量测试工程 | 检查脚本、预览修复，再按环境执行 | [使用指南](./usage-guide) · [性能测试](./performance) |
| 测试报告和缺陷清单 | 核对执行证据、测试门禁与待复测项 | [度量与质量门](./metrics) · [交付验收](/views/guide/delivery#release) |

## 核心能力

| 维度 | 数量 | 说明 |
|------|:----:|------|
| 测试规范 | 11 | 对齐在线 QC 流程规范（01-流程 ~ 11-数据安全） |
| AI Skill | 13 | 功能链 9 + 性能链 3 + 接入编排 1（test-onboarding） |
| MCP 工具 | 23 | wls_test_* 前缀，全部实现并有测试覆盖（v0.22 gen_contract · v0.27 task · v0.34 SIT 三工具） |
| 审计规则 | 25 | T1-T25 确定性扫描器（Playwright/JMeter/用例/E2E 工程），表驱动可扩展 |
| 自动修复 | 6 | F1-F6（v-deep/beforeEach/waitForTimeout/硬编码/afterEach/测试名），修复后强制复验 |
| 执行器 | 3+1 | API 接口测试 + Playwright 自动化 + JMeter 性能 + sit-verify 交付核验（v0.34） |
| CLI 命令 | 28 | init/update/setup/doctor/validate/gen-contract/validate-contract/run-gen/audit/fix/run-api/run-playwright/run-jmeter/perf-compare/e2e-check/dict-sync/gate/report/ci/diff/clean/sit + task/route/explain/status/doctor-host/protocol |

### 版本演进亮点（0.12 → 0.34）

早期版本逐步加入契约生成、执行引擎和报告。后续版本补充了任务回执、运行证据校验和 SIT 交付核验。[查看版本记录](https://github.com/ChenyCHENYU/wl-skills-test/blob/main/CHANGELOG.md)

## 13 个 Skill 流水线

### 功能测试链（9 个）

```text
需求文档
  │
  ├─→ ① test-plan-generator ──── 测试方案（7 章标准化）
  ├─→ ② test-scenario-analyzer ── 业务场景（10 类全覆盖）
  └─→ ③ test-case-generator ───── 功能+流程用例（P0~P3）
        │
        ├─→ ④ test-case-reviewer ── 5 维评审（重读需求）
        ├─→ ⑤ smoke-test-selector ─ 冒烟套件（≤8/15/25）
        │     └─→ ⑥ smoke-test-executor ── 执行+报告
        ├─→ ⑦ test-script-generator ─ Playwright 脚本
        │     └─→ ⑧ universal-test-rules ── 自动化规则基座
        └─→ ⑨ test-quality-analyzer ── DI 质量评估+上线判定
```

| 步骤 | Skill | 用途 | 关键能力 |
|:----:|-------|------|---------|
| ① | test-plan-generator | 测试方案 | 自动读取需求/详设，输出 7 步标准测试方案 |
| ② | test-scenario-analyzer | 场景分析 | 10 类场景（主流程/分支/异常/权限/状态机/回滚/跨周期/批量/多源） |
| ③ | test-case-generator | 用例生成 | 等价类/边界值/场景法/决策表，P0-P3 分级 |
| ④ | test-case-reviewer | 用例评审 | 5 维度：业务覆盖/规范符合/可执行性/数据完整性/边界异常 |
| ⑤ | smoke-test-selector | 冒烟筛选 | 纳入/排除规则、定量套件、可追溯性 |
| ⑥ | smoke-test-executor | 冒烟执行 | 通过/失败判定、重试逻辑、阻断检测 |
| ⑦ | test-script-generator | Playwright 脚本 | 元素识别、动作模式、等待策略、断言标准 |
| ⑧ | universal-test-rules | 通用规则 | 测试流程/断言/异常处理/页面闭环/数据生命周期 |
| ⑨ | test-quality-analyzer | 质量评估 | DI 缺陷分析、模块级通过率、多轮趋势、go/no-go |

### 性能测试链（3 个）

| 步骤 | Skill | 用途 | 关键能力 |
|:----:|-------|------|---------|
| ⑩ | perf-plan-generator | 性能方案 | 场景设计、梯度并发策略、SLA 阈值、环境与监控 |
| ⑪ | perf-script-generator | JMeter 脚本 | .jmx + 参数化 CSV + CLI 命令，含登录鉴权/Token/断言 |
| ⑫ | perf-report-analyzer | 性能报告 | 解析 jtl/监控 CSV，瓶颈诊断、优化建议、3 版本趋势对比 |

### 接入编排（第 13 个 Skill，v0.21.0）

| 步骤 | Skill | 用途 |
|:----:|-------|------|
| ⑬ | test-onboarding | 核对契约来源、生成和校验用例，确认测试环境与数据范围后试跑，归档报告 |

---

## 审计引擎（T1-T25）

按测试资产类型选择检查范围。

| 规则范围 | 对象 | 检测内容 |
|---------|------|---------|
| T1-T5, T12 | Playwright | beforeEach 缺失 / 硬编码 URL / 缺少断言 / 测试名 / 数据清理 / 硬等待 |
| T6-T9, T13-T18 | JMeter | 聚合报告 / ConfigTestElement 致命坑 / SteppingThreadGroup / CSV / LoopController / Header / SLA / PerfMon / ramp |
| T10-T11, T19-T20 | 用例 | P0 覆盖 / 预期结果 / 数量不足 / 异常场景缺失 |
| T21-T25（v0.8.0+） | E2E 工程 | test.only 假闭环 / 受控写入缺安全标记 / 隔离声明漂移 / Bearer 截断 / UI 契约缺 page.route |

```bash
# 审计测试代码
npx --no-install wl-skills-test audit --target ./tests/

# 预览修复范围（F1-F6）
npx --no-install wl-skills-test fix --target ./tests/ --dry-run
```

---

## 执行能力（真实执行引擎）

| 执行器 | 命令 | 说明 |
|--------|------|------|
| API 接口测试 | `run-api` | 根据契约检查请求、响应、数据读回和异常分支。可能写入测试数据，需核对环境和清理记录。 |
| Playwright | `run-playwright` | 执行浏览器脚本，记录通过、失败、跳过及失败步骤。 |
| JMeter | `run-jmeter` | 在批准的压测环境执行方案，分析延迟分位数、吞吐量与错误分布。 |

[使用指南中的执行示例](./usage-guide#工作流-c-冒烟测试执行)

### test-reports 统一报告体系（v0.11.0）

所有报告统一产出到 `test-reports/`：7 类产物自动发现、`history.jsonl` 历史趋势、`--trend` 趋势表、webhook 推送。**详解见 [度量与质量门](/views/testing/metrics#三、test-reports-统一报告体系)**。

### 细粒度用例生成（v0.11.0，v0.14/v0.17/v0.20/v0.22 持续精准化）

使用 `run-gen --contract ./wl-contract.json --granularity field` 追加必填、长度、枚举和数值边界等用例。核对 `autoExec` 标记，给需人工验证的用例补充步骤与记录。

## 质量门与上线判定

测试包 `gate` 按提供的目录或报告执行检查。选择了哪些检查、运行是否有效、哪些用例跳过，都要随候选提交记录。[检查输入与 DI 计算](./metrics) · [工程 Gate 的职责](/views/ecosystem/gate)

## 契约驱动

| 契约来源 | 格式 | 自动生成 |
|---------|------|---------|
| kit | `wl-api-contract.json` | CRUD 用例矩阵 + 权限 + 必填校验 |
| bd | `wl-contract.json` | 5 标准操作 + customOperations + 必填 |
| kit | `page-spec.json` | 页面 CRUD 推断 + Playwright 选择器 |

按[快速上手](./quick-start)选择输出格式与目录。生成后复核字段、数据权限和断言，再执行。

## AI 接入（v0.21.0）：没有契约也能开始

可以请 AI 根据已有需求罗列主流程、异常和未确定的接口字段。能拿到 OpenAPI 文件时，用 `gen-contract` 提取，再用 `validate-contract` 校验。检查业务成功码与真实服务是否一致。

## 五包能力对标

设计包提供流程和规格，Kit、UI 与 BD 分别核对前端实现、界面和后端契约。测试包消费这些资料，从用例追溯到实际执行结果。[查看协作示例](/views/ai-workflow/)

## 详细 Skill 文档

- [功能测试](./functional) — 测试计划 / 场景分析 / 用例生成 / 评审 / 质量评估
- [自动化测试](./automation) — Playwright 脚本 / 通用规则 / 冒烟筛选与执行
- [性能测试](./performance) — 压测方案 / JMeter 脚本 / 报告分析
