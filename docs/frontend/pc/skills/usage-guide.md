---
description: "从原型、详设或口述需求生成页面草案，核对字段与契约后再验证实际交互。"
---

# 使用指南

## 工作流 A：Axure 原型 -> 代码（最常用）

> 从原型、详设或口述需求生成页面草案，核对字段与契约后再验证实际交互。

```
Step 1  发送 Axure HTML 文件夹路径
        "帮我扫描 c:\Users\xxx\原型包\ 下的所有 HTML"

Step 2  AI 执行 prototype-scan -> 输出 page-spec JSON

Step 3  确认 page-spec（检查字段数量，注意 notes 中的歧义项）

Step 4  AI 执行 api-contract -> 输出每个页面的 api.md

Step 5  确认接口（服务缩写、资源名是否正确）

Step 6  AI 执行 page-codegen -> 输出：
        - index.vue + data.ts + index.scss + api.md（每页 4 文件）
        - pages.ts 注册片段
        - mock/[页面名].ts
        - 写入 reports/SYS_MENU_INFO.md（追加模式）

Step 7  AI 输出校验报告

Step 8  菜单注册（menu-sync）
        方式 A - 先查询目标环境中的已有菜单，预览差异并获得写入确认后再同步
        方式 B - 手动：按 SYS_MENU_INFO.md 在后台手动创建

Step 9  字典同步（dict-sync）
        先拉取字典核对编码。需要写入时按目标环境的授权流程确认变更计划。

Step 10 启动开发验证
        pnpm run dev -> 用项目启用的 Mock 或联调接口验证结果
```

## 工作流 B：详设文档 -> 代码（更高精度）

```
Step 1  发送详设文档（MD/Word/表格）
        "按照这份详设文档帮我生成页面"

Step 2  AI 解析详设并提取约定字段 -> 输出 page-spec JSON
        （字段英文名、字典code 直接读取，无需推断）

Step 3  其余步骤同工作流 A 的 Step 3-10
```

**核对重点**：详设中的字段名、枚举和必填约束要与接口契约一致。原型未标明的规则列为待确认项。

## 工作流 C：口述需求 -> 代码（最快速）

> 最快捷。不需要任何文件，直接口述需求，AI 内部自动构建 page-spec 并生成代码。

```
Step 1  直接口述需求
        "帮我生成一个客户档案管理页面，
         有姓名、联系方式、客户类型（下拉），
         支持新增、编辑、删除、导出"

Step 2  AI 内部调用 prototype-scan 模式 0 -> 构建 page-spec JSON
        （AI 自动推断字段名、字典、排列顺序）

Step 3  AI 输出 page-spec 供确认（简要版）

Step 4  继续执行 page-codegen 生成完整代码

Step 5  其余步骤同工作流 A 的 Step 7-10
```

> 适合需求清晰但没有原型文件的场景。请逐一确认推断出的字段名、字典来源、操作权限和空值行为。

## 前置声明

只需 3 个必填项，AI 自动推导目录结构、pages.ts 注册语法和命名前缀：

```markdown
## 前置声明

- 业务域/模块：生产 > 生产棒线材 > AI流程
- 服务前缀：/mmwr/
- 页面清单：客户档案、临时客户档案、客户申请新增、客户申请变更、客户详情
```

按需补充：
- 参考样例路径
- 共享组件说明
- 特殊约定

> AI 推导规则：业务域 -> 注册函数（生产=`gProd` / 销售=`gSale`），模块 -> 目录名（kebab-case）。

## 精度提升技巧

### 技巧 1：一次只处理一个模块

- ❌ 同时发 30 个 HTML -> AI 上下文压力大，容易遗漏
- ✅ 按业务模块分批（每批 5-8 页面）-> 精度更高

### 技巧 2：提前说明约定

```
帮我扫描这些原型：
- 服务缩写统一用 sale
- 所有带 _1 后缀的文件是同一组件在不同上下文（不重复生成）
- productLine 字典 code 用 product_line
```

### 技巧 3：确认 page-spec 再生成代码

**不要让 AI 跳过确认直接生成代码。**

在生成代码之前复核 page-spec JSON：
- page-spec 有误 -> 在规格中修正字段和约束后重新核对
- 代码生成后发现遗漏 -> 找具体文件/函数/字段 -> 同步修正页面、接口和测试用例

### 技巧 4：subTables 要明确交互意图

- ❌ 含糊："页面有一个业务信息表"
- ✅ 明确："业务信息表可以新增删除行（editable: true），但不能行内编辑"

### 技巧 5：共享组件提前识别

```
基本信息/联系人/银行信息 等 8 个 Tab 在新增、变更、详情 3 个页面共用，
请提取到 src/components/local/c_customerTabs/
```

## 13 个 Skill 触发词速查

| 操作 | 触发方式 | Skill |
|------|---------|-------|
| 扫描 Axure 原型 | "扫描这些原型"、"解析 axure"、"页面清单" | ① prototype-scan |
| 生成接口约定 | "生成 api.md"、"接口约定" | ② api-contract |
| 生成页面代码 | "生成页面"、"帮我写代码"、口述需求 | ③ page-codegen |
| 菜单同步 | "同步菜单"、"帮我创建菜单"、"注册菜单" | ④ menu-sync |
| 字典同步 | "同步字典"、"拉取字典"、"dict-sync" | ⑤ dict-sync |
| 权限同步 | "创建角色"、"角色授权"、"挂动作"、"权限同步" | ⑥ permission-sync |
| 规范审计 | "规范审计"、"规范检查"、"代码审计" | ⑦ convention-audit |
| 自动修复 | "修复偏差"、"code-fix"、"自动修复" | ⑧ code-fix |
| 提取组件 | "提取组件"、"template-extract"、"封装模板" | ⑨ template-extract |
| 解析说明书 | "解析说明书"、"规范文档转页面"、"IPO" | ⑩ spec-doc-parse |
| 业务文档提取 | 语义级触发（不依赖固定关键词） | ⑪ business-doc-extract |
| 环境配置 | "环境配置"、"切环境"、"baseURL 标准化"、"客户迁移"、"172迁移" | ⑫ env-config |
| 字典列 Tag 化 | "字典列审计"、"状态列 Tag 化"、"存量改造" | ⑬ status-column-audit |

## 移植到新项目

### 第 1 步：安装工具包

在目标 PC 工程确认已有依赖，再按[首次接入](./#快速开始)预览初始化变更。

### 第 2 步：建立编码规范

对照新项目的宿主入口和同类页面，确认以下内容：
- 路由注册方式
- 组件库（如仍是 Element Plus + @jhlc/jh-ui 则不改）
- 页面目录层级、服务缩写前缀

### 第 3 步：改写 page-codegen 模板

| 需改写的部分 | 当前写法 | 新项目要替换为 |
|-------------|---------|--------------|
| 基类 | `AbstractPageQueryHook` | 新项目的页面基类或 Composition API |
| 查询组件 | `BaseQuery` | 新项目的查询封装 |
| 表格组件 | `BaseTable` | `el-table` 或自定义封装 |
| 分页组件 | `jh-pagination` | `el-pagination` 或自定义 |
| API 调用 | `getAction / postAction` | 项目封装的请求方法 |
| 字典翻译 | `BusLogicDataType.dict` | 项目的字典方案 |
| 路由注册 | `pages.ts + gSale()` | 项目的路由配置方式 |

> 默认模式从包内读取模板。项目需要定制时，先核对本地版本支持的模板扩展方式。

### 第 4 步：验证

拿一个中等复杂度的 Axure 页面走一遍完整流程，确认校验无遗漏。

## 已知局限与应对

| 局限 | 应对 |
|------|------|
| Axure 导出 HTML 结构不统一 | 团队统一 Axure 9.0+ 和导出设置 |
| 静态 HTML 看不出交互行为 | 检查 page-spec 的 notes 字段，补充交互说明 |
| 联动逻辑需人工补充 | 在 api.md 或详设文档中写明联动关系 |
