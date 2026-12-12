---
description: 金恒项目的脚手架、编辑器配置、离线扩展和 Git 提交规范。
---

# 工程工具链

| 要做什么 | 使用工具 | 接入入口 |
|---|---|---|
| 创建金恒 PC 子系统或移动 H5 项目 | `@agile-team/jh4j-cloud-cli` | [创建项目](/scaffold/create) |
| 同步编辑器设置、扩展清单和代码片段 | `@agile-team/vscode-config` | [编辑器配置](/frontend/quick-start/installation#编辑器配置) |
| 在内网或云桌面安装编辑器扩展 | `@agile-team/vscode-config-extensions` | [离线模式](/frontend/quick-start/installation) |
| 在项目里检查提交消息和暂存区代码 | `@robot-admin/git-standards` | [Git 分支与提交规范](/frontend/quick-start/08-git) |

## 配置编辑器

```bash
npx @agile-team/vscode-config
```

支持 VS Code、Cursor、Windsurf、Kiro 和 Qoder。无外网时，可配合离线 VSIX 扩展包完成配置。项目级 AI 指令和 MCP 配置见对应的 [AI 研发与质量验证](/views/ecosystem/#ai-and-quality) 工具。

[查看工程包的 npm 版本与下载量](/views/ecosystem/#project-tooling) · [查找开源脚手架与工具](/views/open-source/)
