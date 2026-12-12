---
description: 按页面场景查找 PC 查询、表格、表单、选择器、分栏和弹窗组件的用法及 API。
---

# PC 组件目录 {#组件库}

<AuthorTag :authors="['ZhuXiang','XieFei']" />

## 按页面选组件 {#📦-说明}

| 要做的页面 | 常用组合 |
| --- | --- |
| 订单查询 | 用 [BaseQuery](/frontend/pc/components/base-query) 收集筛选条件，[BaseToolbar](/frontend/pc/components/base-toolbar) 放操作按钮，[BaseTable](/frontend/pc/components/base-table) 呈现结果。 |
| 左树右表 | 用 [jh-drag-col](/frontend/pc/components/jh-drag-col) 分栏，左侧 [C_Tree](/frontend/pc/components/c-tree) 选节点，右侧列表按节点刷新。 |
| 新增与编辑 | 弹窗可复用 [c_formModal](/frontend/pc/components/c-form-modal)，长表单用 [c_formSections](/frontend/pc/components/c-form-sections) 分区。 |
| 复杂交互表格 | 延续工程已有表格方案。查 [BaseTable / AG Grid 约定](/frontend/pc/12-base-table)，使用 MachTable 时看[分页、编辑与排产场景](/views/ecosystem/mach-table/getting-started#demo)。 |

## 组件用法与 API {#🧭-前往组件文档}

平台控件按项目锁定的 `@jhlc/common-core` 版本查阅。业务封装的导入路径与注册方式见各组件页。

| 用途 | 组件 |
| --- | --- |
| 查询与表格 | [BaseQuery 查询栏](/frontend/pc/components/base-query) · [BaseToolbar 操作栏](/frontend/pc/components/base-toolbar) · [BaseTable 基础表格](/frontend/pc/components/base-table) · [AGGrid 高性能表格](/frontend/pc/components/ag-grid) · [jh-pagination 分页](/frontend/pc/components/jh-pagination) |
| 表单与输入 | [BaseForm 基础表单](/frontend/pc/components/base-form) · [jh-input 输入框](/frontend/pc/components/jh-input) · [jh-input-number 数字输入](/frontend/pc/components/jh-input-number) · [jh-textarea 多行文本](/frontend/pc/components/jh-textarea) |
| 选项与开关 | [jh-select 字典下拉](/frontend/pc/components/jh-select) · [jh-radio-group 单选组](/frontend/pc/components/jh-radio-group) · [jh-checkbox-group 多选组](/frontend/pc/components/jh-checkbox-group) · [jh-switch 开关](/frontend/pc/components/jh-switch) |
| 日期与级联 | [jh-date 日期选择](/frontend/pc/components/jh-date) · [jh-date-range 日期范围](/frontend/pc/components/jh-date-range) · [jh-cascader 级联选择](/frontend/pc/components/jh-cascader) · [jh-tree-picker 树选择](/frontend/pc/components/jh-tree-picker) |
| 业务选择器 | [jh-picker 通用挑选](/frontend/pc/components/jh-picker) · [jh-dept-picker 部门选择](/frontend/pc/components/jh-dept-picker) · [jh-user-picker 用户选择](/frontend/pc/components/jh-user-picker) |
| 内容与状态 | [jh-text 文本展示](/frontend/pc/components/jh-text) · [jh-icon 图标](/frontend/pc/components/jh-icon) · [jh-progress 进度条](/frontend/pc/components/jh-progress) · [C_TagStatus 状态标签](/frontend/pc/components/c-tag-status) |
| 操作与上传 | [jh-button 按钮](/frontend/pc/components/jh-button) · [jh-file-upload 文件上传](/frontend/pc/components/jh-file-upload) |
| 弹层与表单分区 | [jh-dialog 对话框](/frontend/pc/components/jh-dialog) · [jh-drawer 抽屉](/frontend/pc/components/jh-drawer) · [c_formModal 表单弹窗](/frontend/pc/components/c-form-modal) · [c_formSections 表单分区](/frontend/pc/components/c-form-sections) |
| 树与分栏 | [C_Tree 树形组件](/frontend/pc/components/c-tree) · [jh-drag-col 左右分栏](/frontend/pc/components/jh-drag-col) · [jh-drag-row 上下分栏](/frontend/pc/components/jh-drag-row) |
| 标签页 | [jh-tabs 标签页](/frontend/pc/components/jh-tabs) · [jh-tabs-pane 标签面板](/frontend/pc/components/jh-tabs-pane) |
