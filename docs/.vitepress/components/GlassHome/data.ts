interface CatalogLink {
  label: string;
  href: string;
  detail?: string;
}

interface CatalogGroup {
  id: string;
  title: string;
  description: string;
  icon: string;
  featured?: boolean;
  links: CatalogLink[];
}

export const catalogGroups: CatalogGroup[] = [
  {
    id: "project-paths",
    title: "项目开发",
    description: "按技术方向查阅项目架构、开发规范和接入说明。",
    icon: "vpi-layout-list",
    featured: true,
    links: [
      { label: "PC 管理端", detail: "微前端与业务子系统", href: "/frontend/pc/" },
      { label: "Java 后端", detail: "微服务架构与接口约定", href: "/backend/" },
      { label: "移动端 H5", detail: "Robot H5 与宿主桥接", href: "/frontend/mobile-h5/" },
      { label: "移动端基座", detail: "wl-mbase 门户与子应用接入", href: "/frontend/mobile-uniapp/" },
    ],
  },
  {
    id: "project-ecosystem",
    title: "工程生态",
    description: "查找团队维护的平台组件、工具和可复用的业务模板。",
    icon: "catalog-glyph-library",
    featured: true,
    links: [
      { label: "MachTable", detail: "企业数据表格", href: "/views/ecosystem/mach-table/" },
      { label: "MachReport", detail: "报表引擎与打印", href: "/views/ecosystem/mach-report/" },
      { label: "研发工具链", detail: "编辑器预设与离线扩展", href: "/views/ecosystem/toolchain" },
      { label: "业务模板库", detail: "生产、质量、销售与成本", href: "/templates/" },
    ],
  },
  {
    id: "getting-started",
    title: "上手指南",
    description: "准备项目资料、配置工具和启动工程。",
    icon: "vpi-square-pen",
    links: [
      { label: "开工前准备", href: "/views/guide/project-readiness" },
      { label: "开发环境", href: "/views/guide/environment" },
      { label: "项目创建与接手", href: "/views/guide/getting-started" },
    ],
  },
  {
    id: "platform-docs",
    title: "平台手册",
    description: "FSI2 功能说明与日常操作。",
    icon: "vpi-align-left",
    links: [
      { label: "FSI2 平台手册", href: "/platform/" },
      { label: "权限配置", href: "/platform/permission" },
      { label: "工作流", href: "/platform/workflow" },
    ],
  },
  {
    id: "delivery-docs",
    title: "测试与交付",
    description: "测试用例、度量报告与交付验收。",
    icon: "catalog-glyph-verified",
    links: [
      { label: "测试工程指南", href: "/views/testing/" },
      { label: "测试度量与报告", href: "/views/testing/metrics" },
      { label: "Gate 与交付", href: "/views/guide/delivery" },
    ],
  },
  {
    id: "ai-docs",
    title: "AI 协作",
    description: "用项目上下文和规范指导 AI，用工程检查验证产出。",
    icon: "vpi-sparkles",
    links: [
      { label: "AI 工作流", href: "/views/ai-workflow/" },
      { label: "AI 最佳实践", href: "/views/best-practices/" },
      { label: "按任务选工程包", href: "/views/guide/ai-collaboration#engineering-tools" },
    ],
  },
];

export const moreLinks: CatalogLink[] = [
  { label: "常见问题与排障", href: "/views/troubleshooting/" },
  { label: "文档贡献指南", href: "/views/guide/#guide-feedback" },
  { label: "团队与维护者", href: "/views/team/" },
];
