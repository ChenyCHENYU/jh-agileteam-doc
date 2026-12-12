---
description: "在已有 Java 工程中核对工具链、接入后端规范、准备契约、验证生成结果与 Maven 质量报告。"
---

# 后端 — 快速上手

先请技术经理确认服务仓库、模块和目标分支。已有服务先按项目说明启动并跑基线测试。新增服务先拿到团队确认的 Java 工程骨架，再在对应模块准备业务契约。

::: tip 前置知识
- 基线：**Java 8 + Spring Boot 2 + jh4j-cloud 3.1 + MyBatis-Plus**，交付 profile `jh4j3-openapi3@1.0`
- 工具包：`@agile-team/wl-skills-bd`（<NpmVersion pkg="@agile-team/wl-skills-bd" fallback="0.42.0" />），完整能力见 [Skills 集合](/backend/skills/)
:::

---

## 一、环境准备

| 工具 | 版本要求 | 用途 |
|------|---------|------|
| Node.js | **≥ 22** | 运行 wl-skills-bd CLI / MCP |
| JDK | 8（目标工程） | 编译与质量门 |
| Maven | 3.6+ | 构建、J1~J8 质量门（`mvn verify -Pwl-quality`） |
| Git | — | 提交规范（commitlint 校验） |

在目标 Maven 工程根目录核对 `java -version`、`mvn -version` 和 `node --version`。已有接入先用项目锁定的 CLI 检查 `check`、`doctor`。新接入时先预览安装计划。

```bash
npx @agile-team/wl-skills-bd init --json
```

核对选定的编辑器、目标路径和文件差异。确认接入后，使用与预览相同的工具版本和选项，将下方 `PLAN_HASH` 替换为本次返回的 `planHash`。

```bash
npx @agile-team/wl-skills-bd init --plan-hash PLAN_HASH --confirm
npx @agile-team/wl-skills-bd check --json
npx @agile-team/wl-skills-bd doctor --json
```

默认 `compact` 模式写入编辑器入口和 `.wl-skills/state/bd/manifest.json`，规范、模板和示例留在执行包中。需要 MCP 时先确认已安装项目本地依赖，再按团队约定启用。`doctor` 有缺项时先补齐相关前置条件。

以下示例用 `wl-skills-bd` 表示后端 CLI。项目内已安装时可用 `npx --no-install wl-skills-bd`，一次性使用时可用 `npx @agile-team/wl-skills-bd`。将 `src/main` 换成当前模块的真实源码目录。

---

## 二、第一条生成链路（新服务全链路）

### 1. 准备契约

先在目标模块查已有契约。新建时，从任务返回的资源路径查找 `files/.github/templates/examples/feature-category.contract.json`，复制到新契约文件中再按真实需求填写。项目根已安装本地依赖时，Bash 示例为：

```bash
cp -n node_modules/@agile-team/wl-skills-bd/files/.github/templates/examples/feature-category.contract.json wl-contract.json
```

`-n` 保留已有契约。若使用一次性 CLI，按该版本包的实际路径读取示例。旧版展开安装的仓库还可检查 `.github/templates/examples/`。

契约要素：资源名、字段（长度/精度/必填/枚举，标注约束来源）、数据分级、customOperations（submit 等）。**契约缺外部路径、权限、数据库信息或字段语义时会阻断生成**——这是刻意设计，不用模板默认值掩盖未知事实。

### 2. 三段式生成（所有写操作必须走此流程）

先运行前两条命令，核对文件清单、覆盖范围和 `openQuestions`。评审通过后用本次生成计划的哈希替换 `PLAN_HASH`，再执行第三条。安装和代码生成分别使用各自的计划哈希。

```bash
wl-skills-bd codegen validate wl-contract.json                    # 校验契约
wl-skills-bd codegen plan    wl-contract.json --json              # 产出计划 + planHash
wl-skills-bd codegen apply   wl-contract.json --plan-hash PLAN_HASH --confirm   # 确认后落盘
```

标准 CRUD 一次生成 **17 个产物**：模型 ×6（Entity/CreateDTO/UpdateDTO/PageDTO/VO/PageVO）、服务持久层 ×4（Controller/直接 Service/Mapper.java/Mapper.xml）、DDL 资产 ×3、测试骨架 ×2（ServiceTest/ControllerTest）、协作产物 ×2（backend-contract.json / api.md）。失败全量回滚。

### 3. 审计与质量门

在实际业务模块运行审计，查看覆盖范围与未执行项。需要输出 SARIF 报告时加 `--format sarif --output reports/backend.sarif`，这会写入指定报告文件。

```bash
wl-skills-bd validate src/main --json
mvn help:all-profiles
```

安装器不会修改 POM。核对当前模块或其父 POM 已接入目标 Profile 后，再执行项目约定的质量检查。`wl-quality-audit` 用于静态分析，`wl-quality-unit` 用于单元与架构测试，已接入严格配置的项目可执行 `mvn verify -Pwl-quality`。确认日志中实际运行的插件、测试数及报告，遇到 Profile 未激活或检查跳过时，记录缺项并补验。

---

## 三、日常增量（不重跑全链路）

```bash
wl-skills-bd route --input "加个查询接口" --json
wl-skills-bd explain --input "加字段落库" --json
wl-skills-bd task --list
```

`route`、`explain` 用于只读判断。正式执行任务时，`task --input "加个查询接口" --json` 会在 `.wl-skills/state/bd/runs/` 记录计划与预检证据。按任务更新契约、执行真实检查，再用 `status --run-id RUN_ID --json` 验证同一任务的记录。

---

## 四、数据库变更流程（红线）

```bash
wl-skills-bd db preview wl-contract.json                          # DDL 预览 + 基线门禁
wl-skills-bd db drift --snapshot snapshot.json                    # 与线上快照对账
wl-skills-bd db ledger                                            # 审计执行账本
```

- 事实源顺序：**文档（docs/db-spec）→ 契约 → Flyway 迁移**，任何环节缺失都会被对账检出
- 代码生成只产出迁移和预览文件。实际变更走目标环境审批流程。执行后按[回执登记](./skills/db-governance#ddl-receipt)核对审批、迁移内容和账本计划。
- 字段改名需在 `.wl-skills-bd/naming-waivers.json` 登记并审批，warn 标识永久保留

---

## 五、提交与协作

- 提交格式：`type(scope): 功能点-具体内容`（`wl-skills-bd commit check` 可校验）
- 前后端握手：`wl-skills-bd contract diff wl-contract.json --frontend docs/contracts/page.api.md --strict`，支持对比前端 api.md / OpenAPI / 权限清单
- 权限码导出：`wls_be_export_permissions` 产出 kit `SYS_PERMISSION_INFO.md` 片段，供菜单/权限同步直接消费

---

## 六、常见问题

| 问题 | 处理 |
|------|------|
| codegen apply 提示 planHash 漂移 | 契约或数据库事实源在 plan 之后变更过，重新 `plan` 再 `apply` |
| 生成被阻断"缺少数据库信息" | 契约补全 dataSource / schema 字段，不要依赖模板默认值 |
| review 报"新增问题"但行号没改过 | v0.24 起 fingerprint 稳定（source/rule/file/message），确认是同文件第二次同类违规则属真实新增 |
| Maven 质量门本机通过 CI 失败 | 检查本机 Maven settings 是否注入了高版本 compiler（质量夹具锁定 Java 8 参数） |
| 手工直改了库 | 先核实审批与实际变更，补齐文档、契约、迁移和执行回执，再重新对账 |

更多排查见 [使用指南](/backend/skills/usage-guide) 与 [疑难杂症](/views/troubleshooting/)。
