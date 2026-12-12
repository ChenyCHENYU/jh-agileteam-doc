---
description: "触发词：注册路由 / 添加菜单 / 注册页面"
---

# ⑤ 路由注册 route-register

> 触发词：`注册路由` / `添加菜单` / `注册页面`

自动将新页面注册到路由系统，根据页面类型写入不同路由文件。

---

## 输入

页面信息（路径、标题、是否缓存、是否菜单页）

---

## 注册规则

### 子页面路由 → `src/router/modules.mjs` {#子页面路由-→-src-router-modules-ts}

通用业务放在 `businessRoutes`。以下是模板已有的客户档案详情路由，新增页面时换成自己的路径、组件名与权限入口。

```js
{
  path: '/customerDetail',
  name: 'CustomerDetail',
  meta: {
    permissionPath: '/customerArchive',
    title: '客户档案详情',
  },
  component: () => import('@/views/demo/customer/detail.vue'),
}
```

### TabBar 主页 → `build/app-profiles.json` {#tabbar-主页-→-src-router-menu-ts}

按目标预设选择已注册的完整路由路径。模板的 `standalone` 预设如下。

```json
{
  "home": "/dashboard",
  "tabs": ["/dashboard", "/customerArchive", "/mine"],
  "account": true,
  "demos": false
}
```

`integrated` 默认由宿主提供导航。调整 `home` 或 `tabs` 后运行 `pnpm template:validate`，再用实际账号验证菜单是否可见、从详情返回能否恢复列表。

### 详情 / 表单子页面

详情页可沿用列表的 `permissionPath`。新增和编辑共用表单时，按任务分别配置 `permissionAction.create` 和 `permissionAction.edit`。仅需从列表进入的页面无需加入 Tab。

---

## keepAlive 规则

| 页面类型 | keepAlive | 原因 |
|---|---|---|
| 列表页 | `true` | 保留搜索条件 + 滚动位置 |
| 详情页 | `false` | 每次进入需刷新 |
| 表单页 | `false` | 提交后需重置 |

---

## 命名约束

| 项目 | 规则 | 示例 |
|---|---|---|
| path | camelCase | `/customerArchive` |
| name | PascalCase | `CustomerArchive` |
| defineOptions | 与 name 一致 | `defineOptions({ name: 'CustomerArchive' })` |

::: danger 三者必须一致
路由 `name` = `defineOptions({ name })` = `<keep-alive :include>` 的组件名，三者必须完全一致，否则缓存失效。
:::

---

## 上下游

- 上游：[④ 页面代码生成](./page-codegen)
- 下游：[⑥ Mock 生成](./mock-gen)
