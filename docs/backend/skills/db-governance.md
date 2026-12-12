---
description: "四方对账（文档 ↔ 契约 ↔ Flyway ↔ 线上快照）+ 执行账本 + 豁免审批 + 环境分级。核查变更依据、结构快照与执行回执。"
---

# 数据库治理实操

> 四方对账（文档 ↔ 契约 ↔ Flyway ↔ 线上快照）+ 执行账本 + 豁免审批 + 环境分级。现场 DDL 由获授权人员或流水线执行，工具负责核对输入与登记执行回执。

## 命令速查

| 命令 | 作用 | 时机 |
|------|------|------|
| `db preview wl-contract.json` | DDL 预览 + 基线门禁 + 环境执行通道 | 生成后、执行前 |
| `db drift --snapshot snapshot.json` | 线上结构与三方对账（不连库） | 周期性 / 发版前 |
| `db review <contract> [--snapshot] [--output]`（v0.26） | 文档镜像/契约/线上快照**正向逐字段对账报告**（类型含长度/可空/默认值） | apply 前复核 |
| `db snapshot-template [--database] [--output]`（v0.26） | 生成 DBA 快照导出 SQL（MySQL information_schema 只读查询），DBA 执行后即得标准 snapshot.json | 对账前采集 |
| [`db executed`](#ddl-receipt) | 现场 DDL 执行回执入账本 | 每次手工/DBA 执行后 |
| `db ledger` | 审计 DDL 执行账本 | 复盘 / 审计 |

## 标准流程

```text
① 改文档 docs/db-spec（先文档）
      ↓
② 改契约 wl-contract.json（再契约）
      ↓
③ db preview 核对结构，按代码生成计划产出 Flyway 迁移
      ↓
④ dev/sit：按项目流程审批并执行迁移
   pre/prod：DBA/CD + 备份恢复 + 变更窗口
      ↓
⑤ 现场任何手工执行 → db executed 入账本
      ↓
⑥ 周期 db drift 对账 → 无主变更即暴露
```

## 登记已执行的 DDL {#ddl-receipt}

仅在有实际执行记录后登记。先核对表、列、DDL 计划哈希、迁移文件哈希、审批编号、来源依据与实际执行时间。下例使用 Bash 环境变量代指这些经核实的值。

```bash
wl-skills-bd db executed --table "$TABLE_NAME" --column "$COLUMN_NAME" \
  --ddl-plan-hash "$DDL_PLAN_HASH" --migration-hash "$MIGRATION_HASH" \
  --approval-ref "$APPROVAL_REF" --source-ref "$SOURCE_REF" \
  --executed-at "$EXECUTED_AT" --json
```

确认预览内容后，保持原始参数一致，将末尾 `--json` 换成 `--plan-hash LEDGER_PLAN_HASH --confirm`。使用本次账本预览返回的 `planHash`，DDL 计划哈希仍传入 `--ddl-plan-hash`。登记后通过 `db ledger --json` 核查回执，再对结构快照运行 `db drift`。

## 三条红线

| 红线 | 规则 |
|------|------|
| 基线复用 | 文档基线表必须**同名复用**，字段名称/顺序/类型/可空性/默认值/注释精确对账；扩展字段末尾追加 |
| 事实源指纹 | 基线状态 fingerprint 进入 `planHash`——先改文档再生成，跳不过去 |
| 豁免留痕 | 改名/漏实现在 `.wl-skills-bd/naming-waivers.json` 审批登记，**warn 标识永久保留**，绝不静默 |

## 常见场景

**Q：线上有人手工加了一列，下轮 drift 报"无主变更"？**
先核实业务依据及真实审批记录，按上方流程登记并重新对账。误加的列交由负责人与 DBA 评估修复方案。

**Q：表要改名？**
`naming-waivers.json` 登记改名映射与 baselineFields → 审批 → 新旧名对照期间 drift 保留 warn 追溯。

**Q：环境差异？**
dev/sit 核对结构、审批和执行记录，pre/prod 保留 DBA/CD、备份恢复与变更窗口。工具在 pre/prod **默认零写入**。

---

> 实战背景：`demo-produce/docs/db-spec/` 即四方对账的文档镜像（炼钢服务）。
