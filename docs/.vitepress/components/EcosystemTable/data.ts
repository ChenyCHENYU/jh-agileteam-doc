import { packages as skillPackages } from "../PackagesTable/data.ts";

export type CatalogScope = "engineering" | "open-source";

type PackageDetails = {
  name: string;
  title: string;
  description: string;
  doc?: string;
  repository?: string;
  license?: string;
  licenseUrl?: string;
};

export type EcosystemPackage = PackageDetails & (
  | { kind?: "npm"; version: string }
  | { kind: "internal"; version: string; versionNote?: string }
  | { kind: "project"; projectType: string; version: string; versionManifest?: string }
);

export function isPublicPackage(pkg: EcosystemPackage) {
  return pkg.kind === undefined || pkg.kind === "npm";
}

export function packageAnchor(name: string) {
  return "pkg-" + name.replace(/^@/, "").replace(/\//g, "--").toLowerCase();
}

interface PackageGroup {
  id: string;
  title: string;
  description: string;
  packages: EcosystemPackage[];
  resource?: { title: string; href: string };
}

const tableLicense = {
  license: "使用前须取得书面授权",
  licenseUrl: "https://github.com/ChenyCHENYU/MachTable/blob/main/LICENSING.md",
};

const skillDescriptions: Record<string, string> = {
  "wl-skills-design": "把需求和原型整理成流程图、规格说明、数据模型和接口约定。",
  "wl-skills-kit": "用于 PC 管理端开发，可生成业务页面并校验菜单、字典和权限配置。",
  "wl-skills-ui": "用设计令牌和 UI 规则检查页面样式，修正布局与组件使用偏差。",
  "wl-skills-bd": "用接口契约驱动后端生成，检查数据库变更和代码质量。",
  "wl-skills-test": "生成测试用例，执行接口与自动化测试，并汇总报告。",
};

export const catalogs: Record<CatalogScope, PackageGroup[]> = {
  engineering: [
    {
      id: "platform",
      title: "金恒平台",
      description: "金恒 PC 项目使用的 @jhlc 内部依赖和 PC 微前端模板。",
      resource: { title: "平台依赖说明", href: "/views/ecosystem/foundation" },
      packages: [
        {
          name: "@jhlc/common-core",
          kind: "internal",
          version: "3.1.0-prod.14",
          title: "金恒平台组件",
          description: "提供 jh-* 平台组件。wl-ui-produce、wl-ui-public 和 PC 模板均直接锁定此版本。",
          versionNote: "wl-ui-public 的 @jhlc/common-resource 另间接依赖 3.1.0-prod.13。",
          doc: "/frontend/pc/components/jh-button",
        },
        {
          name: "jh4j-ui-template",
          kind: "project",
          projectType: "PC 项目模板",
          version: "1.4.0",
          versionManifest: "https://raw.githubusercontent.com/ChenyCHENYU/jh4j-ui-template/main/package.json",
          title: "金恒 PC 微前端模板",
          description: "创建接入金恒平台的 PC 业务子系统。模板预置平台组件依赖、路由和微前端配置。",
          doc: "/frontend/pc/",
          repository: "https://github.com/ChenyCHENYU/jh4j-ui-template",
        },
        {
          name: "@jhlc/platform",
          kind: "internal",
          version: "3.1.0-prod.9",
          title: "平台运行时",
          description: "由 wl-ui-public 用于初始化平台运行环境。",
        },
        {
          name: "@jhlc/jh-ui",
          kind: "internal",
          version: "3.1.0",
          title: "平台 UI 样式",
          description: "wl-ui-public 从该包引入平台的 Element Plus 样式。",
        },
        {
          name: "@jhlc/common-resource",
          kind: "internal",
          version: "3.1.0",
          title: "平台公共资源",
          description: "由 wl-ui-public 初始化静态资源，注册平台图标。",
        },
        {
          name: "@jhlc/types",
          kind: "internal",
          version: "3.1.0",
          title: "平台类型与枚举",
          description: "定义业务数据类型、请求方法及公用数据结构。",
        },
        {
          name: "@jhlc/utils",
          kind: "internal",
          version: "3.1.0",
          title: "平台公共工具",
          description: "wl-ui-produce 和 wl-ui-public 共同引用的内部工具库。",
        },
      ],
    },
    {
      id: "forms",
      title: "表单校验",
      description: "在业务表单中复用必填、长度、数值边界等校验规则。",
      packages: [
        {
          name: "@robot-admin/form-validate",
          version: "3.4.4",
          title: "表单校验函数库",
          description: "提供规则函数，可接入金恒 PC 项目的表单校验配置。",
          doc: "/frontend/quick-start/11-form-validation",
          license: "MIT",
        },
      ],
    },
    {
      id: "mobile",
      title: "移动端",
      description: "用 Robot_H5 模板开发子应用，通过运行库接入 wl-mbase 门户。",
      packages: [
        {
          name: "Robot_H5",
          kind: "project",
          projectType: "H5 项目模板",
          version: "1.8.0",
          versionManifest: "https://raw.githubusercontent.com/ChenyCHENYU/Robot_H5/main/package.json",
          title: "Robot_H5 应用模板",
          description: "用于开发移动 H5 业务子应用，可独立运行，也可接入 wl-mbase。",
          doc: "/frontend/mobile-h5/",
          repository: "https://github.com/ChenyCHENYU/Robot_H5",
        },
        {
          name: "wl-mbase",
          kind: "project",
          projectType: "内部门户基座",
          version: "1.0.6",
          title: "wl-mbase 移动端基座",
          description: "统一承载移动端子应用，提供登录、公司上下文、导航和宿主桥接。",
          doc: "/frontend/mobile-uniapp/",
        },
        {
          name: "@robot-h5/core",
          version: "1.2.0",
          title: "Robot H5 运行核心",
          description: "由 H5 子应用引用，用于识别宿主、接入桥接和水印等能力。",
          doc: "/frontend/mobile-h5/h5-core/",
          license: "UNLICENSED",
        },
      ],
    },
    {
      id: "tables-and-reports",
      title: "数据表格与报表",
      description: "开发业务列表、制作打印模板，或导出 Excel 和 PDF。",
      packages: [
        {
          name: "@agile-team/mach-table",
          version: "0.38.0",
          title: "MachTable 核心",
          description: "提供企业数据表格的核心能力，用于大数据量列表、筛选和编辑交互。",
          doc: "/views/ecosystem/mach-table/",
          ...tableLicense,
        },
        {
          name: "@agile-team/mach-table-vue",
          version: "0.38.0",
          title: "MachTable Vue 组件",
          description: "在 Vue 3 页面中使用 MachTable，接入响应式数据和 Vue 插槽。",
          doc: "/views/ecosystem/mach-table/getting-started",
          ...tableLicense,
        },
        {
          name: "@agile-team/mach-table-react",
          version: "0.38.0",
          title: "MachTable React 组件",
          description: "在 React 项目中使用 MachTable，通过组件属性接入列定义与事件。",
          doc: "/views/ecosystem/mach-table/getting-started",
          ...tableLicense,
        },
        {
          name: "@agile-team/mach-table-xlsx",
          version: "0.38.0",
          title: "MachTable Excel 扩展",
          description: "表格需要 Excel 导入、导出时按需接入。",
          doc: "/views/ecosystem/mach-table/recipes",
          ...tableLicense,
        },
        {
          name: "@agile-team/mach-report",
          version: "2.21.1",
          title: "MachReport 报表引擎",
          description: "用于宽表、明细报表和工业标签的预览、打印及 PDF、Excel 输出。",
          doc: "/views/ecosystem/mach-report/",
          license: "使用前须取得书面授权",
          licenseUrl: "https://github.com/ChenyCHENYU/MachReport/blob/main/LICENSING.md",
        },
      ],
    },
    {
      id: "project-tooling",
      title: "脚手架与开发环境",
      description: "创建金恒项目，配置编辑器、离线扩展和团队提交规则。",
      packages: [
        {
          name: "@agile-team/jh4j-cloud-cli",
          version: "0.6.3",
          title: "金恒项目脚手架",
          description: "按标准模板创建 jh4j-cloud PC 业务子系统或移动 H5 工程。",
          doc: "/scaffold/",
        },
        {
          name: "@agile-team/vscode-config",
          version: "3.15.0",
          title: "团队编辑器配置",
          description: "安装团队统一的编辑器设置、推荐扩展和代码片段。",
          doc: "/views/ecosystem/toolchain",
          license: "MIT",
        },
        {
          name: "@agile-team/vscode-config-extensions",
          version: "1.1.0",
          title: "编辑器离线扩展包",
          description: "为内网和云桌面提供 VSIX 扩展，配合团队编辑器配置使用。",
          doc: "/views/ecosystem/toolchain",
          license: "MIT",
        },
        {
          name: "@robot-admin/git-standards",
          version: "1.0.6",
          title: "Git 提交规范工具",
          description: "给项目接入 Commitlint、Husky 等工具，自动检查提交信息和代码格式。",
          doc: "/frontend/quick-start/08-git",
          license: "MIT",
        },
      ],
    },
    {
      id: "ai-and-quality",
      title: "AI 研发与质量验证",
      description: "用项目约定指导 AI 协作，对生成的代码、测试和交付结果做检查。",
      resource: { title: "WL Harness 工作台", href: "/views/ecosystem/harness" },
      packages: [
        ...skillPackages.map((pkg) => ({
          name: `@agile-team/${pkg.name}`,
          version: pkg.version,
          title: pkg.docLabel,
          description: skillDescriptions[pkg.name] ?? pkg.scope,
          doc: pkg.doc,
          license: pkg.name === "wl-skills-design" ? "Apache-2.0" : "UNLICENSED",
        })),
        {
          name: "@agile-team/wl-skills-gate",
          version: "0.13.19",
          title: "工程质量门",
          description: "在提交、代码审查或流水线中运行项目检查，汇总可供复核的证据。",
          doc: "/views/ecosystem/gate",
          license: "源码可读，商用需授权",
        },
      ],
    },
  ],
  "open-source": [
    {
      id: "open-frontend",
      title: "开源脚手架与组件",
      description: "面向 Robot Admin 等开源项目及 Naive UI 工程。",
      packages: [
        {
          name: "@agile-team/robot-cli",
          version: "3.3.0",
          title: "Robot CLI",
          description: "用于创建 Robot Admin 等开源模板项目，支持单体、Monorepo 和微前端。",
          repository: "https://github.com/ChenyCHENYU/robot-cli",
          license: "MIT",
        },
        {
          name: "@robot-admin/naive-ui-components",
          version: "0.43.10",
          title: "Naive UI 组件库",
          description: "供采用 Vue 3 和 Naive UI 的项目复用组件。",
          repository: "https://github.com/ChenyCHENYU/naive-ui-components",
          license: "MIT",
        },
      ],
    },
    {
      id: "open-utilities",
      title: "Git、TypeScript 与构建",
      description: "可独立安装的命令行工具和 Vite 插件。",
      packages: [
        {
          name: "git-branch-check-diff-commits",
          version: "1.4.2",
          title: "分支提交对比",
          description: "按提交列出两个 Git 分支之间的差异。",
          license: "MIT",
        },
        {
          name: "git-log-formatter",
          version: "1.2.0",
          title: "Git 日志格式化",
          description: "整理提交记录，便于汇总变更、编写周报。",
          license: "MIT",
        },
        {
          name: "ts-type-cleaner",
          version: "6.1.0",
          title: "TypeScript 类型清理",
          description: "清理 TypeScript 工程中的冗余类型。",
          license: "MIT",
        },
        {
          name: "vite-console-plugin",
          version: "2.1.0",
          title: "Vite 日志处理",
          description: "按构建环境保留或移除 console 调用。",
          license: "MIT",
        },
        {
          name: "vite-plugin-preloader",
          version: "2.3.0",
          title: "Vite 资源预加载",
          description: "控制构建产物的资源预加载。",
          license: "MIT",
        },
      ],
    },
  ],
};
