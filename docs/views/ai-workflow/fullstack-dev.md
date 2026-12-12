---
description: "契约驱动协作：以 wl-api-contract 为中心，前后端并行生成、审计、修复互不阻塞。"
---

# 契约驱动协作（前端 × 后端）

<AuthorTag :authors="['ZhuXiang','CHENY','YangTianGuang']" />

> 以 `wl-api-contract` 为契约中心，前端（kit）与后端（bd）各自展开生成、审计、修复闭环，并行推进互不阻塞。[端到端总览见 AI 工作流](./)。

## 协作模型

| 参与方 | 交接材料 | 先核对 |
| --- | --- | --- |
| 前端 Kit | `page-spec.json`、`api.md` 和页面用到的接口契约 | 字段、操作、分页及权限对应到真实交互。 |
| 后端 BD | `wl-contract.json`、OpenAPI 和权限清单 | 请求方法、路径、数据类型、业务成功码与实际服务一致。 |
| 测试 Test | 本次契约、页面规格和验收条件 | 对变更字段补用例，记录本轮实际执行结果。 |

前后端链路的 Skill 流水线细节见权威页：[前端 Skill 流水线](/frontend/pc/skills/skill-pipeline) · [后端契约流水线](/backend/skills/skill-pipeline)。

## 契约对齐六项约定

下表以标准 CRUD 接口为例。已有服务按双方确认的契约核对方法、路径、状态码和并发控制方式。

| 对齐项 | 约定 |
|--------|------|
| 外部 API 根路径 | 双方一致 |
| 五个操作 | page（POST queryPage）/ detail（GET）/ create（POST save）/ update（PUT updateById）/ remove（DELETE deleteById） |
| 响应格式 | `{ code: 2000, message, data }` |
| 分页 | `data.records` / `data.total` |
| 权限码 | 前后端一致（`module_entity_action`） |
| 乐观锁 | detail 返回 revision → update 回传 revision |

## 权限码与契约比对

```bash
# 在后端项目预览权限码导出，核对目标文件和计划哈希
wl-skills-bd permissions export wl-contract.json --output reports/SYS_PERMISSION_INFO.md --json

# 契约比对（strict 模式阻断不一致）
wl-skills-bd contract diff wl-contract.json \
  --frontend api.md --openapi openapi.json --strict

# 契约变更影响面（新增/作废/需重跑的用例清单）
wl-skills-test diff --old contract.old.json --new wl-contract.json
```

确认目标文件和内容后，使用同一条导出命令追加 `--plan-hash` 和本次返回的哈希值、`--confirm`，再将批准的权限片段合入前端权限清单。若契约变更，重新预览。

## 冲突处理

| 场景 | 处理 |
|------|------|
| 前端先出 page-spec，后端后出 contract | 后端 codegen 时 `contract diff --strict` 对齐 |
| 后端先出 contract，前端后出 page-spec | 前端 api-contract 从 contract 推导 |
| 接口字段变更 | 先改 contract → `diff` 发现差异 → 双方各自 codegen 更新 |
| 权限码不一致 | 核对 `permissions export` 预览，按实际权限清单执行 `contract diff --permissions` 比对 |

## 相关链接

- [AI 工作流总览](./) · [测试阶段工作流](./testing)
- [前端 PC Skills](/frontend/pc/skills/) · [后端 Skills](/backend/skills/) · [测试工程](/views/testing/)
