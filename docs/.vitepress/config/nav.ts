import type { DefaultTheme } from "vitepress";

/**
 * 导航栏配置
 * 原则：一级 ≤ 9 项；每个入口必须有真实落地页（禁止空 link 占位）
 */
export const nav: DefaultTheme.NavItem[] = [
  {
    text: "快速上手",
    link: "/views/guide/",
    activeMatch: "/views/guide/",
  },
  {
    text: "工程生态",
    items: [
      { text: "生态全景", link: "/views/ecosystem/" },
      { text: "MachTable 数据表格", link: "/views/ecosystem/mach-table/" },
      { text: "MachReport 报表引擎", link: "/views/ecosystem/mach-report/" },
      { text: "wl-skills-gate 质量门", link: "/views/ecosystem/gate" },
      { text: "WL Harness 工作台", link: "/views/ecosystem/harness" },
      { text: "工程工具链", link: "/views/ecosystem/toolchain" },
      { text: "金恒平台依赖", link: "/views/ecosystem/foundation" },
    ],
  },
  {
    text: "AI 实践",
    items: [
      { text: "按任务选工程包", link: "/views/guide/ai-collaboration#engineering-tools" },
      { text: "AI 工作流", link: "/views/ai-workflow/" },
      { text: "前后端契约协作", link: "/views/ai-workflow/fullstack-dev" },
      { text: "AI 最佳实践（L0-L7）", link: "/views/best-practices/" },
      { text: "成熟度对照（部门 L0-L5）", link: "/views/best-practices/maturity" },
    ],
  },
  {
    text: "前端",
    items: [
      {
        text: "前端基础",
        items: [
          { text: "介绍", link: "/frontend/quick-start/" },
          { text: "快速开始", link: "/frontend/quick-start/getting-started" },
          { text: "安装配置", link: "/frontend/quick-start/installation" },
        ],
      },
      {
        text: "PC 端",
        items: [
          { text: "概览 & 技术选型", link: "/frontend/pc/" },
          { text: "架构设计", link: "/frontend/pc/architecture" },
          { text: "扩展规范", link: "/frontend/pc/standards" },
          { text: "PC 组件目录", link: "/ui-components/" },
          { text: "Skills 集合", link: "/frontend/pc/skills/" },
        ],
      },
      {
        text: "移动端 H5",
        items: [
          { text: "概览 & 技术选型", link: "/frontend/mobile-h5/" },
          { text: "扩展规范", link: "/frontend/mobile-h5/standards" },
          { text: "Skills 集合", link: "/frontend/mobile-h5/skills" },
          { text: "@robot-h5/core", link: "/frontend/mobile-h5/h5-core/" },
        ],
      },
      {
        text: "移动端 uniApp",
        items: [
          { text: "概览 & 技术选型", link: "/frontend/mobile-uniapp/" },
          { text: "子应用 10 分钟接入", link: "/frontend/mobile-uniapp/quick-access" },
          { text: "H5 子应用集成方案", link: "/frontend/mobile-uniapp/integration" },
          { text: "App 集成与发布", link: "/frontend/mobile-uniapp/app-integration" },
          { text: "消息中心架构设计", link: "/frontend/mobile-uniapp/message-center" },
          { text: "钉钉集成方案", link: "/frontend/mobile-uniapp/dingtalk" },
        ],
      },
      {
        text: "样式方案",
        items: [
          { text: "概述", link: "/views/styling/" },
          { text: "UnoCSS 最佳实践", link: "/views/styling/unocss-best-practices" },
          { text: "SCSS 最佳实践", link: "/views/styling/scss-best-practices" },
        ],
      },
      {
        text: "模板库",
        items: [
          { text: "模板总览", link: "/templates/" },
          { text: "生产领域", link: "/templates/produce/" },
          { text: "质量领域", link: "/templates/quality/" },
          { text: "销售领域", link: "/templates/sale/" },
          { text: "成本领域", link: "/templates/cost/" },
        ],
      },
    ],
  },
  {
    text: "后端",
    items: [
      { text: "概览 & 技术选型", link: "/backend/" },
      { text: "快速上手", link: "/backend/quick-start" },
      { text: "架构设计", link: "/backend/architecture" },
      { text: "MES 集成实战", link: "/backend/integration-mes" },
      { text: "开发规范", link: "/backend/standards" },
      { text: "Skills 集合", link: "/backend/skills/" },
    ],
  },
  {
    text: "测试",
    link: "/views/testing/",
    activeMatch: "/views/testing/",
  },
  {
    text: "工程脚手架",
    link: "/scaffold/",
    activeMatch: "/scaffold/",
  },
  {
    text: "宣贯方案",
    link: "/views/rollout/",
    activeMatch: "/views/rollout/",
  },
  {
    text: "更多",
    items: [
      { text: "平台手册", link: "/platform/" },
      { text: "开源工具", link: "/views/open-source/" },
      { text: "疑难杂症", link: "/views/troubleshooting/" },
      { text: "团队英雄墙", link: "/views/team/" },
    ],
  },
];
