---
description: "创建工程、检查环境、查看模板来源和管理本机缓存的 jh4j 命令。"
---

# 命令参考

新建工程先看[创建项目](./create)。接手项目用 `info` 查已生成的来源，`list` 看可选模板，`doctor` 查运行环境。CLI 0.7 起可使用 `create --dry-run --json` 输出生成计划。

---

## list — 查看模板 Catalog

```bash
jh4j list
jh4j list --json
```

列出当前可用模板（内置 + 外部 Catalog 合并后的结果）。`--json` 输出完整模板定义，便于在 CI 或文档中解析。

---

## doctor — 环境体检

```bash
jh4j doctor
jh4j doctor --json
```

检查 Node、pnpm、Git 版本与模板环境是否满足要求。**新成员接手或模板拉取失败时的第一步。**

### 检查项明细

| 检查项 | 要求 | 不满足的表现 |
|--------|------|-------------|
| Node.js | `^22.13.0 \|\| ^24.0.0`（22.13+ 的 22.x 或 24.x） | CLI 拒绝执行 / 模板初始化脚本兼容性风险 |
| pnpm | `>= 11.8.0` | doctor 报红；项目 `preinstall` 只允许 pnpm |
| Git | 已安装且可用 | 模板拉取（Git 源）与 Git 初始化失败 |
| 模板 runtime | 目标模板 `template.manifest.json` 声明的 `runtime.node` 范围匹配当前 Node | 模板初始化前即拦截，避免生成后才发现不兼容 |

> 默认体检侧重本机。`complete: false` 表示仍有未检查项。确需验证来源时可用 `jh4j doctor --template mobile.robot-h5 --network`，会访问远程模板并可能更新缓存。

---

## info — 项目元数据

```bash
jh4j info .
jh4j info . --json
```

读取生成项目中的 `.jhlc/project.json`，用于确认该项目由哪个模板版本、CLI 版本和创建参数生成。业务开发者不应手动修改其中的模板来源字段。

---

## template validate — 校验模板契约

```bash
jh4j template inspect --template mobile.robot-h5 --json
jh4j template validate ../jh4j-ui-template
jh4j template validate ../../Robot_H5
```

`inspect` 查看模板参数、运行时和可选能力。`validate` 还会运行模板中的校验脚本，维护者应在确认模板来源后执行。

---

## config — 用户配置

用户配置默认保存在 `~/.jh4j/config.json`。

```bash
jh4j config list
jh4j config get autoInstall
```

`config set`、`unset`、`reset` 均会改变本机后续创建的默认行为。单次试用优先用命令行参数，团队复用则按项目维护已脱敏的参数文件。

| 配置项 | 说明 |
| --- | --- |
| `catalogFile` | 外部 Catalog JSON 文件 |
| `templateSource` | 全局模板源覆盖；设置后不再自动尝试 Catalog 备用源 |
| `templateRef` | 默认 Git 标签或分支覆盖 |
| `npmRegistry` | npm Registry，必须能提供项目使用的企业定制包 |
| `jhlcRegistry` | `@jhlc` 私有 Registry |
| `autoInstall` | 创建后是否自动安装依赖，默认 `false`；通常保持默认 |
| `autoGit` | 创建后是否初始化 Git 仓库 |
| `cacheTtlMinutes` | 显式 ref 的缓存有效期，`0` 表示每次刷新 |

### 环境变量

| 变量 | 作用 |
| --- | --- |
| `JH4J_HOME` | 修改 CLI 数据根目录（默认 `~/.jh4j`），影响 config 与 cache 位置 |
| `JH4J_CATALOG_FILE` | 加载外部 Catalog，等价于配置项 `catalogFile` |
| `JH4J_UI_TEMPLATE_SOURCE` | PC 模板专属源覆盖 |
| `JH4J_MOBILE_TEMPLATE_SOURCE` | H5 模板专属源覆盖 |

---

## cache — 模板缓存

远程 Git 和压缩包模板缓存在：

```text
~/.jh4j/cache/templates
```

显式指定 ref 时，缓存默认有效期为 60 分钟。内置 `latest` 策略每次联网先核对正式标签和提交，命中相同提交才复用。

```bash
jh4j cache list --json
jh4j create h5-demo --template mobile.robot-h5 --yes --offline --dry-run
```

`--offline` 使用已有缓存或本地来源。`--no-cache` 跳过读取，获取成功后仍会更新缓存。`cache clear` 会影响当前 `JH4J_HOME` 下其他项目可用的离线模板，排查单次拉取优先用 `--no-cache`。

---

## 下一步

- 模板从哪些源拉取、如何容灾：[模板来源 & Catalog](./templates)
- 自己维护一个模板需要做什么：[模板接入规范](./template-spec)
- 遇到拉取失败、依赖问题：[常见问题](./faq)
