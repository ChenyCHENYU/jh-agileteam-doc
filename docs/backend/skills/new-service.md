---
description: "任务模式 full：从已确认的工程骨架到'契约 → 代码 → DDL → 单测 → 审计 → 质量门'的最短路径。规则子集：B1~B32 + J1~J8。"
---

# new-service — 新服务全链路

> 任务模式 `full`：从已确认的工程骨架到"契约 → 代码 → DDL → 单测 → 审计 → 质量门"的最短路径。规则子集：B1~B32 + J1~J8。

## 什么时候用

先由技术经理确认服务仓库、父 POM 和目标模块，再按[后端快速上手](../quick-start)完成接入。这里演示如何在该工程中生成新业务模块。

## 全链路步骤

```bash
# 0. 环境体检（JDK/Maven/Profile/质量门探针）
wl-skills-bd doctor

# 1. 模块登记（Catalog：重复契约/路由/Flyway 版本从此阻断）
wl-skills-bd catalog plan --module order --json
# 用真实模块名替换 order。核对该模块登记计划后确认
wl-skills-bd catalog apply --module order --plan-hash CATALOG_PLAN_HASH --confirm

# 2. 准备契约并校验
# 复用当前模块已有契约。首次新建时按快速上手从执行包中取示例并填入业务事实
wl-skills-bd codegen validate wl-contract.json

# 3. 三段式生成（17 个产物）
wl-skills-bd codegen plan    wl-contract.json --json
wl-skills-bd codegen apply   wl-contract.json --plan-hash CODEGEN_PLAN_HASH --confirm

# 4. 审计 + 质量门
wl-skills-bd validate src/main --format sarif --output reports/backend.sarif
mvn help:all-profiles
# 已接入严格质量 Profile 的工程
mvn verify -Pwl-quality
```

## 产物清单（标准 CRUD）

| 组 | 产物 |
|----|------|
| 模型 ×6 | Entity / CreateDTO / UpdateDTO / PageDTO / VO / PageVO |
| 服务持久层 ×4 | Controller / 直接 Service / Mapper.java / Mapper.xml |
| DDL ×3 | 正向 migration / 人工恢复说明 / 风险审批预览 |
| 测试 ×2 | ServiceTest / ControllerTest（行为契约骨架） |
| 协作 ×2 | backend-contract.json / api.md |

## 红线

- 契约缺外部路径、权限、数据库信息或字段语义 → **阻断生成**，不用模板默认值掩盖
- apply 后二次修改契约 → 重新 plan（planHash 漂移即拦截）
- 生成的 DDL 只是预览文件，**不连接数据库**——执行走[数据库治理](/backend/skills/db-governance)

## 延伸阅读

- [契约流水线](/backend/skills/skill-pipeline) · [架构设计](/backend/architecture) · 实战参照 `demo-produce`（炼钢服务，bd review canary 试点模块）
