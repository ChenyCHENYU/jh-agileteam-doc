---
description: "jh4j-cloud-cli 版本说明与升级指南：各版本变化与升级注意事项。"
---

# 版本说明与升级

<AuthorTag :authors="['CHENY']" />

> 当前 CLI：`@agile-team/jh4j-cloud-cli`（<NpmVersion pkg="@agile-team/jh4j-cloud-cli" fallback="0.7.0" />）。完整变更见仓库 `CHANGELOG.md`，本页只讲**使用者需要知道的事**。

---

## 一、CLI 版本与模板版本是解耦的

| 想确认什么 | 查看方式 | 如何判断 |
| --- | --- | --- |
| 本机 CLI | `jh4j --version` | 与团队选定的 CLI 版本核对 |
| 准备生成的模板 | `jh4j create h5-demo --template mobile.robot-h5 --yes --dry-run` | 查看实际标签、提交、选项和目标目录 |
| 已经生成的工程 | 在工程中执行 `jh4j info .` | 以生成时的来源和元数据为准 |

内置模板默认按语义版本选择最新正式 Git 标签。需要复现时显式指定 `--ref` 并核对提交。已有项目的依赖和业务改动独立维护，先比较模板差异，再按任务范围迁移。

---

## 二、版本演进 {#二、版本演进-0-5-0-→-0-6-3-使用者视角}

| 版本 | 使用变化 |
| --- | --- |
| 0.7.0 | PC 与 H5 均采用 `latest` 正式标签策略，支持离线缓存、本地模板和结构化预览。Node.js 22.x 下限调整为 22.13。 |
| 0.6.3 | 移动端模板基线升级 Robot_H5 `v1.7.1`（`@robot-h5/core@^1.1.4`：wl-mbase 宿主识别、App/PDA SDK 按需加载） |
| 0.6.1~0.6.2 | JH4J 品牌终端主题（真彩渐变、`NO_COLOR` 兼容）；完成态结果面板分区重排；移动端基线 v1.7.0（PDA 兼容构建、动态标题、单头部导航） |
| 0.6.0 | 模板直选（PC/移动端互不混淆）；**快速创建 vs 自定义创建**两种方式；创建完成结果面板；移动端模板接入 |
| 0.5.x | 交互精简：单模板自动选择、模块标识自动推导、默认不安装依赖（`--install` 显式开启） |

更早版本见仓库 `CHANGELOG.md`。

---

## 三、升级操作

临时体验新版本可用 `npx` 单次运行，先做环境检查和生成预览。

```bash
npx @agile-team/jh4j-cloud-cli@latest doctor --json
npx @agile-team/jh4j-cloud-cli@latest create pc-demo --template web.jh4j-mf-remote --yes --dry-run
```

若团队统一使用全局 CLI，先记录旧版本，再按分发约定升级。复现旧行为时，使用指定 CLI 版本与模板 `--ref`，将新工程生成到独立目录。

## 四、升级检查清单

- [ ] 核对 Node.js、pnpm 和 Git，查看 `doctor` 的失败项和未检查项。
- [ ] 核对目标模板、正式标签、提交和包源。远程预览可能更新本地缓存。
- [ ] 在新目录试跑创建和启动，验证 PC 公共模块或 H5 对应预设。
- [ ] 比较配置、锁文件和变更记录，再决定已有项目需要迁移的部分。
