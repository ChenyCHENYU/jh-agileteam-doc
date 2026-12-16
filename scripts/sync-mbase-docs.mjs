/**
 * mbase 文档站内化同步（4 份：integration / message-center / app-integration / quick-access）
 * 用法：node scripts/sync-mbase-docs.mjs [--mbase <wl-mbase 目录>] [--dry-run]
 * 规则：以 mbase 仓库 docs 为单一事实源——全量替换 + 来源横幅 + 仓库内链映射到站内路径。
 * 已含横幅的文件同样会被刷新（幂等：横幅不重复插入）。
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { hasPrivateExample, publicMobileExample } from "./lib/public-docs.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const argIdx = process.argv.indexOf("--mbase");
const defaultMbase = [join(root, "../common/wl-mbase"), join(root, "../wl-mbase")]
  .find((dir) => existsSync(join(dir, "docs")));
if ((argIdx > -1 && !process.argv[argIdx + 1]) || (argIdx === -1 && !defaultMbase)) {
  console.error("请通过 --mbase <wl-mbase 仓库路径> 指定文档来源");
  process.exit(1);
}
const mbaseDocs = resolve(
  argIdx > -1 ? process.argv[argIdx + 1] : defaultMbase, "docs"
);
if (!existsSync(mbaseDocs)) {
  console.error(`mbase docs 目录不存在：${mbaseDocs}`);
  process.exit(1);
}

const siteDir = join(root, "docs/frontend/mobile-uniapp");

// 仓库内链 -> 站内路径
const linkMap = [
  // VitePress 片段引用按文件路径解析，普通页面链接使用无扩展名的站内路径。
  [/(@include:\s*)\.\/集成文档\.md/g, "$1./integration.md"],
  [/\.\/集成文档\.md/g, "./integration"],
  [/\.\/APP集成与发布\.md/g, "./app-integration"],
  [/\.\/图片水印能力与服务端接入\.md/g, "./watermark"],
  [/\.\/断点续传能力设计与接入\.md/g, "./chunk-upload"],
  [/\.\/移动端消息中心使用与架构说明\.md/g, "./message-center"],
  [/\.\/子应用10分钟快速接入\.md/g, "./quick-access"],
  [/\.\/钉钉免登方案\.md/g, "./dingtalk"],
  [/\.\/钉钉拍照定位JSAPI鉴权对接文档\.md/g, "./dingtalk#dingtalk-jsapi-auth"],
  [/\.\/多端构建与环境说明\.md/g, "/frontend/mobile-uniapp/"],
];

// 仓库锚 -> VitePress 实际 heading id（仓库 TOC 锚格式与 VitePress slug 规则不一致，
// 此映射来自构建产物 dist 实测 id；仓库自身渲染不受影响，仅站内修正）
const anchorMap = [
  ["#零阅读路径与接入边界", "#零、阅读路径与接入边界"],
  ["#一整体架构", "#一、整体架构"],
  // v3.9 起：旧中文数字章节锚点已随重构废弃移除；章节锚点使用文档内显式 <a id>
  ["#推荐使用跨端媒体-sdk", "#推荐-使用跨端媒体-sdk"],
  ["#断点续传断网排队", "#断点续传-断网排队"],
  ["./message-center#73-审批详情", "./message-center#_7-3-审批详情"],
  ["./message-center#6-移动端地址与消息路由契约", "./message-center#_6-移动端地址与消息路由契约"],
  ["./message-center#96-业务接入约定与兼容策略", "./message-center#_9-6-业务接入约定与兼容策略"],
  ["#84-当前安全域过渡", "#_8-4-当前安全域过渡"],
  // v3.9 章节重构（编号章节 + 显式 HTML 锚点）后的映射，直接指向真实锚点
  ["./integration#五、桥接通信协议", "./integration#五桥接通信协议"],
  ["./integration#九、公司上下文透传", "./integration#九公司上下文透传"],
  ["./integration#普通消息与审批业务页面的后端配置", "./integration#message-publish"],
  ["#钉钉--普通-h5", "#钉钉-普通-h5"],
  ["./app-integration#二子应用接入开发者必读", "./app-integration#二、子应用接入-开发者必读"],
  ["./app-integration#23-底层桥接协议", "./app-integration#_2-3-底层桥接协议"],
  ["./chunk-upload#三服务端协议必须实现", "./chunk-upload#三、服务端协议-必须实现"],
  ["#⑦-权限与异常页面协同避免子应用空白", "#权限与异常页面协同-避免子应用空白"],
  ["#4.2-可选接入体验更好", "#42-可选接入体验更好"],
  ["#⑥-apppda-双向返回导航单头部规则适用于所有宿主", "#app-pda-双向返回导航-单头部规则适用于所有宿主"],
  ["#⑥-apppda-单头部导航", "#app-pda-双向返回导航-单头部规则适用于所有宿主"],
];

// VitePress 会重写 Markdown 链接的片段，但不会改写显式 HTML id。
// 为接入文档保留仓库锚点，并补上已发布链接使用的 VitePress 别名。
const integrationAnchorAliases = new Map([
  ["①-移动端入口路径统一部署在-mbase缩写-路径下", "_1-移动端入口路径统一部署在-mbase缩写-路径下"],
  ["92-子应用-url-参数", "_92-子应用-url-参数"],
  ["94-数据刷新与存量接口兼容", "_94-数据刷新与存量接口兼容"],
  ["42-可选接入体验更好", "_42-可选接入体验更好"],
  ["⑤-h5--钉钉页面标题同步给门户", "_5-h5-钉钉页面标题同步给门户"],
  ["84-后端接口说明已上线", "_84-后端接口说明已上线"],
  ["101-线上环境", "_101-线上环境"],
  ["1033-第二步在业务初始化前获取基座环境", "_1033-第二步在业务初始化前获取基座环境"],
  ["1035-验收与审计", "_1035-验收与审计"],
  ["105-nginx-配置示例", "_105-nginx-配置示例"],
]);

const jobs = [
  { src: "集成文档.md", dst: "integration.md", banner: "来源：`wl-mbase` 仓库 `docs/集成文档.md`——本页以仓库为单一事实源，基座发版后同步刷新。" },
  { src: "移动端消息中心使用与架构说明.md", dst: "message-center.md", banner: "来源：`wl-mbase` 仓库 `docs/移动端消息中心使用与架构说明.md`。" },
  { src: "APP集成与发布.md", dst: "app-integration.md", banner: "来源：`wl-mbase` 仓库 `docs/APP集成与发布.md`。" },
  { src: "子应用10分钟快速接入.md", dst: "quick-access.md", banner: "来源：`wl-mbase` 仓库 `docs/子应用10分钟快速接入.md`——第一次接入跑通最小闭环，完整协议见 [H5 子应用集成方案](./integration)。" },
];

const dryRun = process.argv.includes("--dry-run");
const prepared = jobs.map((job) => {
  const srcPath = join(mbaseDocs, job.src);
  if (!existsSync(srcPath)) {
    throw new Error("未同步，缺少源文档：" + job.src);
  }
  let c = publicMobileExample(readFileSync(srcPath, "utf8"));
  const flagged = c.split("\n").findIndex(hasPrivateExample);
  if (flagged !== -1) throw new Error("未同步，请检查脱敏：" + job.src + ":" + (flagged + 1));
  for (const [re, to] of linkMap) c = c.replace(re, to);
  for (const [from, to] of anchorMap) c = c.split(from).join(to);
  if (job.dst === "integration.md") {
    for (const [id, alias] of integrationAnchorAliases) {
      const marker = `<a id="${id}"></a>`;
      const aliasMarker = `<a id="${alias}"></a>`;
      if (!c.includes(aliasMarker)) c = c.replace(marker, `${marker}\n${aliasMarker}`);
    }
  }
  if (job.dst === "app-integration.md") {
    // 保留旧文档对业务调用和能力配置两节的深链接。
    c = c.replace(/^### 2\.2 通过 Core 调用$/m, '<a id="_2-2-业务调用方式-零改动"></a>\n\n$&')
      .replace(/^## 三、子应用调用宿主能力$/m, '<a id="三、能力白名单配置-基座侧"></a>\n\n$&');
  }
  const lines = c.split("\n");
  let insertAt = 1;
  while (insertAt < lines.length && lines[insertAt].trim() === "") insertAt++;
  const inject = [`> 📦 ${job.banner}`, ``, `<AuthorTag :authors="['CHENY']" />`, ``];
  lines.splice(insertAt, 0, ...inject);
  if (["integration.md", "message-center.md"].includes(job.dst)) {
    lines.unshift("---", "outline: 2", "---", "");
  }
  return { file: job.dst, content: lines.join("\n") };
});

// 全部源文档通过检查后才允许写入，预览时不触碰站点文件。
for (const { file, content } of prepared) {
  const target = join(siteDir, file);
  const changed = !existsSync(target) || readFileSync(target, "utf8") !== content;
  if (changed && !dryRun) writeFileSync(target, content, "utf8");
  console.log(!changed ? "未变化" : dryRun ? "待更新" : "已更新", file);
}
