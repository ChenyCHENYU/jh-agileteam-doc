---
description: "从需求、页面规格和接口契约提出可验证的用例，完成测试执行并提交证据。"
---

# 测试阶段工作流

从验收条件选用例，从执行记录判断哪些行为已经验证。以[订单状态筛选](/views/guide/testing#execution)为例，既要看请求里的状态，也要核对翻页、重置和不同账号下的结果总数。

## 阶段流程

| 现有材料 | 下一步 | 要留下的结果 |
| --- | --- | --- |
| 只有需求与原型 | 对照角色、状态和异常分支列出场景 | 可复现步骤、预期结果、待确认的接口事实 |
| 有页面规格或接口契约 | 核对版本后生成用例，补齐实际字段、测试数据和断言 | 评审过的用例或脚本 |
| 已有测试脚本 | 审计后在指定环境执行，记录失败与跳过情况 | 目标环境、候选提交、执行报告和数据清理情况 |
| 准备提审 | 汇总本轮测试检查，关联到候选提交 | [工程 Gate](/views/guide/delivery#review)所需的测试证据 |

## 关键命令

已接入 Test 且仓库已有 `./tests/` 脚本时，在项目根目录检查脚本质量。审计会记录结果，修复预览列出拟修改的文件。

```bash
npx --no-install wl-skills-test audit --target ./tests/
npx --no-install wl-skills-test fix --target ./tests/ --dry-run
```

查[如何生成用例与执行测试](/views/testing/quick-start)或[按实际输入组合测试门禁](/views/testing/metrics)。脚本审计结果和业务用例执行结果分别记录。

## 在全链路中的位置

| 输入 | 来源 | 输出 | 去向 |
|------|------|------|------|
| wl-contract / api-contract / page-spec | bd / kit | 用例矩阵 + 细粒度用例 | 测试资产 + `plan-input.json`（AI 写计划的数据侧） |
| 双方代码 | 前端 / 后端 | 审计报告 / 执行报告 / 质量分 | CI 卡点 + 飞书/企微推送 |
| 契约变更 | 任意方 | `diff` 受影响用例清单 | 回归范围决策 |

## 深入阅读

命令全参、11 条规范、DI 指标口径与指标解读指南，见 **[测试工程板块](/views/testing/)**（[快速上手](/views/testing/quick-start) · [度量与质量门](/views/testing/metrics)）。
