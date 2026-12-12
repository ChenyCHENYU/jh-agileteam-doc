import { defineConfig } from "vitepress";
import { nav } from "./config/nav.ts";
import { sidebar } from "./config/sidebar.ts";
import { search } from "./config/search.ts";
import { vite } from "./config/vite.ts";

/**
 * VitePress 主配置文件
 * @description 站点的核心配置，包括标题、描述、主题等
 */
export default defineConfig({
  title: "AGILE TEAM",
  description: "金恒研发文档与工程生态，涵盖项目架构、开发规范、组件工具、平台手册、AI 协作与测试交付。",
  lang: "zh-CN",
  cleanUrls: true,

  // 站点图标
  head: [
    ["link", { rel: "icon", href: "/favicon.ico" }],
    ["link", { rel: "apple-touch-icon", sizes: "180x180", href: "/logo.png" }],
    ["meta", { name: "theme-color", content: "#667eea" }],
    // Open Graph（og:image 必须是绝对 URL，否则社交爬虫不抓图）
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:image", content: "https://www.jhat.tech/logo.png" }],
    // Twitter Card
    ["meta", { name: "twitter:card", content: "summary" }],
    ["meta", { name: "twitter:image", content: "https://www.jhat.tech/logo.png" }],
  ],

  transformHead({ pageData, siteData }) {
    const title = pageData.title && pageData.title !== siteData.title
      ? `${pageData.title} · ${siteData.title}`
      : siteData.title;
    const description = pageData.description || siteData.description;
    return [
      ["meta", { property: "og:title", content: title }],
      ["meta", { property: "og:description", content: description }],
      ["meta", { name: "twitter:title", content: title }],
      ["meta", { name: "twitter:description", content: description }],
    ];
  },

  // 主题配置
  themeConfig: {
    logo: "/logo.png",
    nav,
    sidebar,
    search,

    // 编辑链接
    editLink: {
      pattern:
        "https://github.com/ChenyCHENYU/jh-agileteam-doc/edit/main/docs/:path",
      text: "✏️ 在 GitHub 上编辑此页",
    },

    // 社交链接
    socialLinks: [
      { icon: "github", link: "https://github.com/ChenyCHENYU" },
      {
        icon: {
          svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg>',
        },
        link: "https://www.tzagileteam.com/",
        ariaLabel: "友情链接",
      },
    ],

    // 页脚
    footer: {
      message:
        "You may not distribute, modify, or sell this software without permission.",
      copyright: "Copyright © 2026 金恒科技 AGILE TEAM",
    },

    // 最后更新时间
    lastUpdated: {
      text: "最后更新于",
      formatOptions: {
        dateStyle: "short",
        timeStyle: "medium",
      },
    },

    // 文档页脚
    docFooter: {
      prev: "上一页",
      next: "下一页",
    },

    // 文档目录与页内大纲
    sidebarMenuLabel: "文档目录",
    aside: true,
    outline: {
      label: "页面导航",
      level: [2, 4],
    },

    // 返回顶部
    returnToTopLabel: "返回顶部",
  },

  // Markdown 配置
  markdown: {
    image: { lazyLoad: true },
    lineNumbers: true,
    theme: {
      light: "github-light",
      dark: "github-dark",
    },
  },
  // Vite 配置
  vite,
  // 站点地图（对搜索引擎收录生效）
  sitemap: {
    hostname: "https://www.jhat.tech",
  },
  // 死链检查已开启（历史规划页均已落地；如临时需要跳过可设为 true）
  ignoreDeadLinks: false,
});
