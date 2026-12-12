---
description: "先检查 GitHub、Gitee 或自定义模板源是否可访问，再检查本地 Git 代理和凭据配置。--no-cache 可强制刷新本地缓存，排除缓存陈旧问题。"
---

# 常见问题

## 模板拉取失败

```bash
jh4j doctor --json
jh4j cache list --json
```

先看本机运行时与未检查项。需要联网确认时执行 `jh4j doctor --template web.jh4j-mf-remote --network`，该操作可能更新模板缓存。主源无法确认版本时，按提示检查代理、凭据和可用缓存，使用 `--offline --dry-run` 预览本机已有版本。

---

## 手动安装依赖

项目生成后，先核对 `.npmrc`、包源连通性和 `pnpm-lock.yaml`。已有锁文件执行下方命令。新工程首次生成且确实没有锁文件时，执行 `pnpm install` 并审阅生成的锁文件。

```bash
pnpm install --frozen-lockfile
```

::: warning 企业定制包
PC 模板包含 `element-plus` 企业定制版本等**非 scope 依赖**，默认 npm Registry 必须能够提供这些包，不能只把 `@jhlc` 指向内部源。
:::

---

## 只生成文件，不初始化 Git

```bash
jh4j create jh4j-ui-orders --yes --skip-git
```

---

## 强制使用指定模板源

```bash
jh4j create jh4j-ui-orders \
  --source ./jh4j-ui-template \
  --template web.jh4j-mf-remote \
  --yes --dry-run
```

指定 `--source` 后该来源作为强制来源，不再自动尝试 Catalog 中的备用源。

---

## 关闭完整 Git 与代码质量规范

```bash
jh4j create jh4j-ui-orders --yes --no-standards
```

仅在团队决定对新工程关闭该可选能力时使用。PC 模板会精简提交工具和相关开发依赖，删除旧锁文件后需重建。Robot H5 在初始化 Git 前关闭提交工具启用配置，保留检查、依赖与锁文件。接手已有仓库按项目现有 Hooks 和规范执行。

---

## 查看项目由哪个模板生成

```bash
jh4j info .
jh4j info . --json
```

项目元数据位于 `.jhlc/project.json`，记录模板 ID、模板版本、CLI 版本和创建参数。

---

## 在 CI 中批量初始化

使用 `--yes` 跳过交互，配合 `--config` 读取参数文件，或直接传全部参数：

```bash
jh4j create jh4j-ui-orders \
  --yes \
  --category frontend \
  --template web.jh4j-mf-remote \
  --module orders \
  --title "订单中心" \
  --port 8123 \
  --skip-install
```

---

## doctor 报 pnpm 版本不满足

新模板指定 `pnpm@11.8.0`。先核对当前目录中的 `packageManager`、终端 `pnpm --version` 以及 `node --version`。按项目的版本管理方式切换到匹配版本，存量仓库以分支声明为准。

---

## Node 版本不满足 {#node-版本不满足-22-12-24-x}

CLI 和两套新模板允许 Node.js 22.13 起的 22.x 或 24.x，推荐 24。已安装 nvm 且本机已有 24 时可在本终端切换。

```bash
nvm use 24
node --version
pnpm --version
```

---

## 企业 Registry 报 401 / 私有包 404

1. 在工程目录核对默认源与 `@jhlc:registry`，检查网络与企业证书。
2. 401 / 403 先核对账号和访问授权，私有凭据通过团队提供的用户配置或 CI 密钥注入。
3. 404 检查依赖的准确版本与包源。PC 定制的 `element-plus` 从默认源解析，单独设置 `@jhlc` 还需要核对默认源。

---

## 自定义了 JH4J_HOME 后缓存"丢了"

缓存与配置都在 JH4J_HOME（默认 ~/.jh4j）下。设置过该环境变量的终端才有同一份缓存——换终端/换用户时要么统一环境变量，要么接受重新拉取模板。

---

## --force 覆盖目录，旧项目还能找回吗

优先换一个空目录。`--force` 在初始化与校验成功后通过备份和同文件系统重命名替换已有普通目录，遇到故障先保留目标目录和备份，核对内容再恢复。已有仓库无需重新生成。

---

## 想试用比 Catalog 更新的模板版本

CLI 0.7 起，内置 PC 与 H5 模板默认解析最新正式标签。试用指定标签或复现历史版本时，先检查计划中的来源、标签和提交。

```bash
jh4j create h5-demo --template mobile.robot-h5 --ref v1.8.0 --yes --dry-run
```

详见[版本说明与升级](./upgrade)。
