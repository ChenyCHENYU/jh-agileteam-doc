# 贡献指南

感谢为 AGILE TEAM 文档站贡献内容！本文帮你快速定位"改哪里、怎么验证"。

## 环境与命令

```bash
pnpm install   # Node.js 22+，pnpm 版本见 package.json
pnpm dev       # 本地开发 → http://localhost:8866
pnpm build     # 全量校验 + 构建（提交前务必本地跑通）
```

`pnpm build` 依次执行：

| 步骤 | 脚本 | 拦截内容 |
|------|------|---------|
| 类型检查 | `pnpm typecheck` | TypeScript 和 Vue 类型错误 |
| 头像检查 | `scripts/localize-avatars.mjs --check` | 构建只检查。新增外部头像时单独执行 `pnpm avatars:local`，核对本地图片与引用差异 |
| 侧边栏检查 | `scripts/check-sidebar.mjs` | 导航死链和孤儿页 |
| 版本与脱敏检查 | `scripts/check-data.mjs` | 正文中的固定包版本、已知客户标识或内网 IP。截图、凭据和新增客户名称仍需人工核对 |
| 团队数据检查 | `scripts/check-team-data.mjs` | 成员数据和作者标记不一致 |
| 死链检查 | `scripts/check-links.mjs` | 正文站内相对链接 404 |
| 构建 | `vitepress build` | SSG 渲染错误 |
| 站点地图与体积 | `scripts/fix-sitemap.mjs`、`scripts/check-bundle.mjs` | 排除迁移旧页与 404，检查 JS 体积预算 |
| 锚点检查 | `scripts/check-anchors.mjs` | 最终 HTML 中的站内锚点跳转失效 |

任何一步失败都会中断——**不要用跳过检查的方式绕过**，按报错修。

## 常见修改的入口

| 要改什么 | 去哪里 |
|---------|--------|
| 顶部导航 / 侧边栏 | `docs/.vitepress/config/nav.ts` / `sidebar.ts` |
| 团队成员（英雄墙） | `docs/.vitepress/components/*TeamHero/data.ts` |
| 五包基础信息（版本兜底/链接） | `docs/.vitepress/components/PackagesTable/data.ts` |
| 生态看板包清单 | `docs/.vitepress/components/EcosystemTable/data.ts` |
| 全局样式 | `docs/.vitepress/theme/custom.css` |

## 硬性约定

1. **版本号一律用 `<NpmVersion pkg="@agile-team/xxx" fallback="当前值" />`**，不写死——`check-data` 会拦截。历史变更表述（"v2.18.0 起…"）不受限。
2. **新增包**：在 `EcosystemTable/data.ts` 追加一行（npm 已无匿名 scope 枚举接口，无法全自动）。
3. **数字口径**：Skill/MCP/规范数等以包实测为准（`npm pack` 下载 tarball 数文件），不凭记忆写。
4. **提交规范**：Conventional Commits（`docs(scope): 描述`），推 main 自动触发 Vercel 部署与 CI。
5. 发版同步流程见 `scripts/SYNC-CHECKLIST.md`。

## 逐页编辑

1. **概览页**开头说明适用人群、适用场景和第一步。把工具的完整命令或参数放在参考页，概览只保留典型入口。
2. **接入指南**按环境要求、最小可运行示例、验证结果和常见失败组织。涉及不同宿主或版本时，在对应步骤写明适用范围。
3. **规范和参考页**核对参数、约束、示例与当前事实源。版本、规则数量和兼容矩阵尽量复用集中数据。改标题时保留常用深链接的锚点。
4. **同步页**通过来源横幅定位上游。四份 `wl-mbase` 文档先在上游修改，运行 `node scripts/sync-mbase-docs.mjs --dry-run` 查看范围，核对后再去掉 `--dry-run` 同步。迁移旧页保留目标页链接，并在 frontmatter 中设置 `noindex` 和 `search: false`。

先从[首页](docs/index.md)和[指南](docs/views/guide/index.md)校验角色入口，再按读者路径检查[前端](docs/frontend/quick-start/index.md)、[后端](docs/backend/quick-start.md)及[测试](docs/views/testing/quick-start.md)快速上手。接下来处理长篇接入指南、平台操作手册和组件参考页。
