---
description: "PC 和 H5 模板的正式标签、来源优先级、离线缓存和外部 Catalog 配置。"
---

# 模板来源 & Catalog

从 CLI 0.7 起，内置 PC、H5 模板的 `defaultRef` 均为 `latest`。联网时按语义版本选主源最新正式 Git 标签，跳过 beta、rc 等预发布标签。主源 Git 查询失败时会尝试 GitHub API，备用源的同名标签还需通过提交校验。实际来源可在生成目录运行 `jh4j info .` 查看。

---

## 支持的来源类型

- 本地模板目录
- Git HTTP、HTTPS、SSH 和 `file://` 地址
- 本地 `.tgz`、`.tar.gz`、`.tar` 文件
- HTTP(S) 模板压缩包

### 来源解析顺序

```text
--source 或 --local-template
→ 模板专属环境变量（如 JH4J_UI_TEMPLATE_SOURCE）
→ 用户配置 templateSource
→ Catalog defaultSource + sources
```

::: warning 强制来源
一旦通过 `--source`、环境变量或用户配置 `templateSource` 指定来源，该来源将作为**强制来源**，不再自动尝试 Catalog 中的备用源。
:::

---

## 内置模板源

从 npm 安装后，PC 模板按以下顺序尝试远程源：

```text
https://github.com/ChenyCHENYU/jh4j-ui-template.git
→ https://gitee.com/ycyplus163/jh4j-ui-template.git
```

移动端模板使用以下主备源。

```text
https://github.com/ChenyCHENYU/Robot_H5.git
→ https://gitee.com/ycyplus163/robot_-h5.git
```

::: tip 本地联调
模板维护者可显式传入 `--local-template` 查找工作区模板，或用 `--source` 指定本地目录。目录直接读取当前文件。
:::

### 固定模板版本

复现历史项目先用 `jh4j info .` 核实原模板标签和提交。比如复现 H5 已有标签，可先预览。

```bash
jh4j create h5-demo --template mobile.robot-h5 --ref v1.8.0 --yes --dry-run
```

临时指定其他来源：

```bash
jh4j create jh4j-ui-orders \
  --source https://git.example.com/templates/jh4j-ui-template.git \
  --ref main
```

---

## 模板缓存

远程 Git 和压缩包模板缓存在 `~/.jh4j/cache/templates`，显式指定 ref 时缓存默认有效期 60 分钟。`latest` 每次联网核对主源，缓存标签和提交一致才复用。`--offline` 优先使用对应标签的已有缓存，未指定标签时在缓存中选择最高正式版本。详见 [命令参考 — cache](./commands#cache-—-模板缓存)。

---

## 外部 Catalog

通过 `JH4J_CATALOG_FILE` 或用户配置中的 `catalogFile` 加载外部 Catalog。**相同模板 ID 会覆盖内置定义**，其他 ID 会追加到模板列表。

```json
{
  "schemaVersion": 1,
  "templates": [
    {
      "id": "web.jh4j-mf-remote",
      "name": "JH4J PC 微前端业务模板",
      "description": "企业 PC 业务子系统",
      "category": "frontend",
      "defaultSource": "https://git.example.com/templates/jh4j-ui-template.git",
      "sources": [
        "https://git-backup.example.com/templates/jh4j-ui-template.git"
      ],
      "sourceEnvironment": "JH4J_UI_TEMPLATE_SOURCE",
      "defaultRef": "main",
      "status": "stable",
      "tags": ["vue", "vite", "module-federation"]
    }
  ]
}
```

Catalog JSON Schema 位于 [`catalog.schema.json`](https://github.com/ChenyCHENYU/jh4j-cloud-cli/blob/main/catalog.schema.json)，关键字段：

| 字段 | 说明 |
| --- | --- |
| `schemaVersion` | 固定 `1` |
| `id` | 模板 ID，匹配 `^[a-z][a-z0-9.-]+$`，如 `web.jh4j-mf-remote` |
| `category` | `frontend` / `backend` / `mobile` |
| `defaultSource` | 默认模板源（Git / 压缩包 / 本地路径） |
| `sources` | 备用源列表，主源不可用时依次降级 |
| `sourceEnvironment` | 覆盖该模板源的专属环境变量名 |
| `defaultRef` | 默认分支或标签 |
| `status` | `stable` / `beta` |

---

## 自己维护模板？

新增或定制模板的接入规范（manifest、初始化脚本、元数据）见 [模板接入规范](./template-spec)。
