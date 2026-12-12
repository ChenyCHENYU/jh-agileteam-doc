---
description: 从真实契约或已有脚本开始，核对测试产物、执行范围和质量门证据。
---

# 测试快速上手

首次使用准备 Node.js 20 或更高版本，在目标项目根目录操作。已有测试脚本可以直接看第三节。只想核对契约时，执行 `validate-contract` 即可。

## 一、安装与体检（3 分钟）

如果项目已锁定 `@agile-team/wl-skills-test`，按仓库锁文件恢复工具。首次接入由项目负责人用本项目的包管理器添加开发依赖。以下以 pnpm 和 Codex 为例。

```bash
pnpm add -D @agile-team/wl-skills-test
pnpm exec wl-skills-test init --hosts codex --dry-run
```

核对预览中的目标目录和宿主，再去掉 `--dry-run` 初始化。已接入项目直接体检，按本轮需要准备浏览器或 JMeter。

```bash
pnpm exec wl-skills-test doctor
pnpm exec wl-skills-test doctor-host --host codex --json
```

## 二、接入与用例生成（8 分钟）

### 有上游契约（kit / bd）

在根目录放好已确认的契约，或替换下方路径。校验通过后生成用例草稿。生成命令会写文件，请指定空闲输出路径。

```bash
pnpm exec wl-skills-test validate-contract --contract ./wl-contract.json
pnpm exec wl-skills-test run-gen --contract ./wl-contract.json --output ./orders-cases.md
```

有 `page-spec.json` 时，可按需要选择一种页面测试产物。

| 需要的产物 | 在 `pnpm exec wl-skills-test run-gen --contract ./page-spec.json` 后追加 |
| --- | --- |
| 已有 Playwright 项目，补一份脚本 | `--type playwright --output ./tests/orders.spec.js` |
| 建立独立的七层 E2E 工程 | `--type e2e --output ./e2e`，再按[工程说明](./automation#e2e-工程化生成-v0-8-0-run-gen-type-e2e)核对路由和测试配置 |

### 没有契约（v0.22 新路径：从后端 Swagger 直接提取）

有后端导出的 OpenAPI JSON 时，可在本地转换。核对生成结果中的操作、路径和业务成功码，再按上节生成用例。

```bash
pnpm exec wl-skills-test gen-contract --swagger ./openapi.json --module order --output ./wl-contract.json
pnpm exec wl-skills-test validate-contract --contract ./wl-contract.json
```

只有需求和原型时，可先整理[功能用例](./functional)。把待确认的接口事实列入评审。

## 三、审计与修复（3 分钟）

选择实际存在的脚本目录。审计会写检查记录，`fix --dry-run` 预览可自动修复的内容。

```bash
pnpm exec wl-skills-test audit --target ./tests/
pnpm exec wl-skills-test fix --target ./tests/ --dry-run
```

确认文件范围和修改内容后，去掉 `--dry-run` 才会写回脚本。核对差异和复扫结果。独立 E2E 工程使用 `pnpm exec wl-skills-test e2e-check --target ./e2e` 检查脚本归属和安全标记。

## 四、深度执行（10 分钟）

按改动选择验证方式。检查测试环境、账号权限、可用数据和清理方式后，再运行有写入或负载的测试。已有 Playwright 项目使用上面的 `./tests/` 时，先核对脚本和目标地址，再执行：

```bash
pnpm exec wl-skills-test run-playwright --test-dir ./tests/
```

- **独立 E2E 工程**按生成工程的 README 配置依赖和登录态，执行相应脚本。
- **接口测试**可能新增、修改、删除业务数据。在隔离测试环境执行，复核断言和清理记录。[接口执行示例](./usage-guide#工作流-c-冒烟测试执行)
- **性能测试**先确认压测窗口、并发和停止条件，按批准的方案独立执行。[性能测试](./performance)

## 五、质量门与上线判定（2 分钟）

已有测试脚本时，可单独检查脚本审计门。此命令仅检查 `./tests/` 中的测试资产。

```bash
pnpm exec wl-skills-test gate --audit-dir ./tests/
```

按项目要求追加冒烟、E2E、DI 或性能证据，逐项查看实际执行范围。记录候选提交、目标环境、失败和跳过项，再将报告交给[工程 Gate 与交付评审](/views/guide/delivery#review)。[测试门禁参数与判定口径](./metrics)

## 下一步

- [使用指南](/views/testing/usage-guide) — 各命令完整参数
- [测试规范](/views/testing/standards/) — 11 条规范详解
- [度量与质量门](/views/testing/metrics) — DI 指标口径与指标解读
- [自动化 E2E 工程化](/views/testing/automation#e2e-工程化生成-v0-8-0-run-gen-type-e2e) — 7 层编排细节
