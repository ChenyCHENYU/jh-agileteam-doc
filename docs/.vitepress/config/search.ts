import type { DefaultTheme } from "vitepress";
import { catalogs, packageAnchor, type CatalogScope } from "../components/EcosystemTable/data.ts";
import { scenarios } from "../components/mach-table-scenarios.ts";

// Vue 渲染的目录与场景没有 Markdown 正文。索引复用同一份数据和真实锚点。
function catalogSections(scope: CatalogScope) {
  return catalogs[scope].map(group => {
    const entries = group.packages.map(pkg =>
      `### ${pkg.title} · ${pkg.name} {#${packageAnchor(pkg.name)}}\n\n${pkg.description}`
    );
    return [`## ${group.title} {#${group.id}}\n\n${group.description}`, ...entries].join("\n\n");
  }).join("\n\n");
}

const sections: Record<string, string> = {
  "views/ecosystem/index.md": catalogSections("engineering"),
  "views/open-source/index.md": catalogSections("open-source"),
  "views/ecosystem/mach-table/getting-started.md": scenarios.map(scene => {
    const details = scene.checks.map(check => `${check.effect} ${check.api.join(" ")}`);
    return `## ${scene.label} · ${scene.title} {#scene-${scene.id}}\n\n${details.join(" ")}`;
  }).join("\n\n"),
};

// 只给现有章节增加常用检索词，展示标题、页面内容和 URL 均沿用原文。
const keywords: Record<string, Record<string, string>> = {
  "views/guide/getting-started.md": {
    "new-project": "新建工程 创建项目 新建项目 拉取模板",
    "take-over": "项目接手 接手项目 接手工程 存量项目",
  },
  "scaffold/index.md": { page: "脚手架 项目脚手架 脚手架安装 jh4j-cloud-cli" },
  "views/guide/environment.md": { page: "开发环境 环境配置 环境搭建 开发环境配置" },
  "frontend/mobile-uniapp/quick-access.md": { page: "移动端接入 子应用接入 基座接入 H5接入" },
  "views/ecosystem/mach-report/index.md": { page: "报表打印 打印报表 标签打印 MachReport" },
  "platform/report-guide.md": { page: "平台报表 报表打印 打印报表 jh4j-cloud-report" },
  "views/ecosystem/gate.md": { page: "Gate 质量门禁 工程门禁 质量门 wl-skills-gate" },
};

export const search: DefaultTheme.Config["search"] = {
  provider: "local",
  options: {
    async _render(src, env, md) {
      const path = env.relativePath;
      const extra = sections[path];
      let html = await md.renderAsync(extra ? `${src}\n\n${extra}\n` : src, env);
      if (env.frontmatter?.search === false) return "";
      const terms = keywords[path];
      if (terms) {
        html = html.replace(/<h([12])\b[^>]*\bid="([^"]+)"[^>]*>.*?<\/h\1>/g, (heading, level, id) => {
          const words = terms[level === "1" ? "page" : id];
          return words ? `${heading}\n${words}\n` : heading;
        });
      }
      return html;
    },
    locales: {
      root: {
        translations: {
          button: {
            buttonText: "搜索文档",
            buttonAriaLabel: "搜索文档",
          },
          modal: {
            noResultsText: "无法找到相关结果",
            resetButtonTitle: "清除查询条件",
            footer: {
              selectText: "选择",
              navigateText: "切换",
            },
          },
        },
      },
    },
  },
};
