# 移动端消息中心使用与架构说明

> 📦 来源：`wl-mbase` 仓库 `docs/移动端消息中心使用与架构说明.md`。

<AuthorTag :authors="['CHENY']" />

> **声明与致谢：** 移动端消息中心的统一接入、架构梳理和文档完善，离不开平台组小伙伴在平台能力、接口联调和技术经验方面给予的支持。特别感谢大家开放协作、倾囊相助的高风亮节，谨致敬意。

供子应用开发、平台配置和联调人员使用。站内消息、钉钉工作通知和子应用页面按入口配置，验收时以目标环境实际返回的数据和页面为准。

## 0. 接入速查

| 场景 | 在哪里配置 | 点击后到哪里 |
| --- | --- | --- |
| 纯通知，例如环保环境质量报警 | OAMS 发送时使用非 `FLOW_*`、`type=1` 的消息，填 `title/content`，`showUrl` 留空 | 基座正文弹窗 |
| 有页面的普通通知 | OAMS 发送时使用 `type=1`，`showUrl` 填实际移动路由 | 基座中的子应用页面，导航成功后标读 |
| 普通业务待办，例如环保隐患排查 | OAMS 发送时使用 `type=2`，`showUrl=/mbase/hb/ep/hazard/rectification` | 基座中的任务页面，由业务完成后回写已办 |
| 平台审批待办 | 流程消息用 `FLOW_COMMENTS` 等办理模板，提供流程实例 ID 和待办 ID | 基座审批办理页，操作受节点权限控制 |
| 平台审批结果 | 流程消息用 `FLOW_OTHERS_PASS`、`FLOW_END` 等模板，提供流程实例 ID | 基座只读审批详情 |
| 泛微流程 | 泛微消息使用 `resourceType=1001`，`showUrl` 填 `/sp/workflow/flowpage/view/<流程页面ID>` | 同环境 `/weaver/` 免登后打开原流程 |
| 审批详情里查看完整单据 | 发起流程时填 `mobileBusinessUrl`，确认审批响应 `flowInstance.mobileBusinessUrl` 已返回 | 「业务页面」，或按约定内嵌的只读详情 |
| 从钉钉进入消息列表、业务页或审批 | 在卡片点击字段配置该环境的 `/mbase/relay.html` 链接 | 基座免登后进入对应列表，再按入口打开目标 |

移动端与 PC 共用 OAMS 的消息、模板和状态。移动端列表固定用 `GET /oams/oaMessage/listMy`，并传 `searchPc=false`。两端用各自可访问的页面地址，先验证各端列表的实际响应。新业务可以从[子应用接入步骤](./integration#messages)开始，再按下表看完整示例。

| 联调任务 | 直接看 |
| --- | --- |
| 配置普通通知、环保待办、审批业务页面 | [站内地址与真实例子](#message-routing-mobile) |
| 给钉钉消息加可点击链接，并返回正确页签 | [钉钉三类入口与编码示例](#message-dingtalk-entry) |
| 子应用入口在另一域名，或直达后出现「页面丢失」 | [同源映射与网关回退](#message-route-history) · [设备请购案例](#message-route-device-example) |
| 需要按接口或实际症状定位问题 | [跳转排障表](#message-troubleshooting) · [接口清单](#message-api-reference) |

## 1. 站内记录与外部触达

正式业务先通过 OAMS 留存，再按平台约定配置接收终端。消息列表和顶部轻提醒共用站内分流。钉钉负责外部触达，送达、点击和业务办结需要分别验收。钉钉清理通知或更换终端后，站内记录仍可按分类、状态、日期和关键词查询。

| 场景 | 推荐配置 |
| --- | --- |
| 仅站内投递 | 按平台约定配置站内终端 `pc`，用两端列表确认终端可见性 |
| 华新正式消息、项目群广播 | 站内留痕，按需追加 `DingTalk` 群机器人通道 |
| 其他项目允许个人工作通知 | 站内留痕，按项目要求追加 `DingTalkPersonal` 并确认账号映射 |
| 仅验证钉钉群配置 | 单独使用 `DingTalk`，用于验证群机器人通道 |

基座处理自己的登录、公司上下文及子应用放行。钉钉工作通知另有应用凭据、接收账号和通道权限。华新客户项目不启用个人账号方式，配置参照[消息模板与推送端](#message-template-setup)。

## 2. 使用说明：角色分工与标准交付流程

### 2.1 角色职责

| 角色             | 必须确认的事项                                                              |
| ---------------- | --------------------------------------------------------------------------- |
| 项目经理         | 消息场景、接收人、是否需要办理、送达渠道、验收证据、失败兜底                |
| 技术经理         | 模板编码、业务分类、状态模型、移动地址、子应用注册、终端与安全              |
| 业务后端         | 调用统一发送接口；写入关联 ID；业务完成后调用 `finish`；撤销时调用 `remove` |
| 平台/OAMS 管理员 | 维护消息模板、推送端、终端参数和字典                                        |
| 移动端负责人     | 维护消息路由、子应用白名单、审批详情和外部入口                              |
| 测试人员         | 按状态、入口、模板、终端、设备和异常场景完成矩阵验证                        |
| 运维人员         | 检查 OAMS、RocketMQ、钉钉接口、Nginx 静态中转页和日志                       |

### 2.2 一条消息的完整生命周期

```text
业务事件发生
  -> 业务服务调用 MessageServiceUtil / RemoteOaMessageService
  -> OAMS 按 tempNo 读取模板
  -> 合并模板默认值与本次消息覆盖值
  -> 生成 oa_message 记录
  -> 按 terminals 投递 RocketMQ 外部通道
  -> PC / 移动端从 /listMy 查询同一消息记录
  -> 用户阅读讯息，OAMS 更新 hasRead
  -> 用户处理待办，业务成功后调用 finish(relativeId, relativeType)
  -> OAMS 更新 handled
```

关键原则：

- 发送成功不等于外部通道送达成功，外部通道通过 RocketMQ 异步执行。
- 打开待办不等于完成待办。
- 审批或业务动作成功后，才允许更新 `handled=true`。
- 钉钉推送失败不能删除 OAMS 记录，用户仍可在消息中心处理。

## 3. 使用说明：最终用户操作

### 3.1 进入消息中心

用户可以从以下入口进入：

- 底部“消息”Tab。
- 首页消息入口或消息角标。
- 全局顶部新消息提醒。
- 钉钉工作通知中的详情链接。

消息 Tab 和顶部通知角标显示：

```text
总未处理数 = 未读讯息数 + 待办数
```

### 3.2 分类与四类状态

顶部业务分类来自 `businessType` 字典。当前常见配置为：

- `resourceType=2`：审批流。
- `resourceType=1`：通用业务。
- `all`：全部。

具体编码与名称以部署环境字典为准，不要在业务代码中硬编码分类名称。

四类状态的查询规则：

| 页面状态 | OAMS 查询条件      | 用户动作               |
| -------- | ------------------ | ---------------------- |
| 未读     | `type=1&hasRead=0` | 查看后可标记已读       |
| 已读     | `type=1&hasRead=1` | 只表示已阅读           |
| 待办     | `type=2&handled=0` | 需要完成审批或业务动作 |
| 已办     | `type=2&handled=1` | 业务已经完成           |

未读 / 已读是阅读状态，待办 / 已办是办理状态，不能互相替代。

### 3.3 搜索、筛选、刷新和分页

- 输入关键词后可选择「当前列表」或「全部消息」。全部消息跨分类、跨状态查询，移动端将关键词传给列表接口的 `title` 参数。
- 日期筛选按消息创建时间传递 `beginDate/endDate`。
- 下拉刷新同时刷新列表、分类计数和四状态计数。
- 滚动到底部按 15 条一页继续加载。
- 切换业务分类会刷新分类计数、状态计数和当前列表。
- 切换四类状态只刷新当前列表。

### 3.4 已读与批量操作

- 打开未读讯息时，移动端先调用 `readBatch` 标记已读，再打开详情。
- “一键已读”只处理当前业务分类下的未读讯息，不处理待办。
- “批量标记”只在“未读”页出现，只允许选择当前已加载的未读讯息。
- 待办被查看后仍保持待办，只有业务完成后才进入已办。

当前代码在“全部”分类执行一键已读时会把 `resourceType=all` 传给后端，且参数通过 PUT Body 发送，而服务端接口按 RequestParam 接收；该链路需要修正后再按“全部未读均被标记”验收。其它具体业务分类也需在联调时确认 RequestParam 绑定。

### 3.5 置顶

每条消息可置顶或取消置顶，对应：

```http
PUT /oams/oaMessage/star?id={messageId}
PUT /oams/oaMessage/unStar?id={messageId}
```

当前 `/listMy` 默认按置顶、置顶时间、创建时间倒序返回。

### 3.6 无法打开消息时

移动端不会把配置错误静默降级到工作台，而是停留在消息中心并显示：

- 缺少流程参数。
- 缺少移动端业务地址。
- 地址未匹配到已注册子应用。

错误弹层可复制模板编码、消息 ID、关联 ID、业务分类和失败原因，提交给平台管理员排查。

### 3.7 顶部新消息提醒

顶部提醒是消息中心的轻量触达层，不是独立消息体系：

- 覆盖新出现的所有消息模板，包括普通业务通知、流程结果、抄送和待办，不再只筛选 `FLOW_*`。
- 第一次启动只建立基线，不弹历史未读或历史待办。
- 默认 90 秒巡检；发现新消息后 60 秒；长时间无变化或失败后 180 秒。
- 每轮查询四状态计数和少量候选消息，即使未读与待办总数未变也检查新的消息 ID；当前仍只查询两类消息各前 5 条，不代表已实现全量增量同步。
- 新候选全部进入提醒队列；等待队列超过 5 条时合并为消息汇总，点击进入消息中心。单条默认展示 8 秒。
- 位于消息中心、应用在后台、页面隐藏、访客模式或未登录时不弹。
- 已发出的轮询在切后台后才返回时，不入队、不消耗新消息 ID；返回前台后继续补查。重复点击及卸载、设置变化后的关闭动画不得误关下一条消息。
- 点击提醒才按既有规则标记讯息已读并打开目标；弹出本身不标已读。
- 同一用户最多持久化 80 个已巡检或接收的消息 ID，避免页面切换、设置恢复和网络重试重复弹出。

“通知设置”沿用本机 `portal_notif_prefs`，现已控制应用内弹层。全局关闭或设备本地时间 22:00 - 08:00 免打扰期间不弹出提示，仍巡检并刷新计数；重新开启后不逐条补弹静默期间已巡检的消息。设置变化会清除按旧设置排队的弹层。按应用设置仅在 `appCode` 等于注册应用 ID，或可信 `showUrl` 可匹配注册子应用时生效；无法识别归属时遵循全局设置。开关不改变消息留存、已读、已办状态，不控制钉钉提醒，也未约定任何绕过设置的系统警报等级。

<a id="message-template-setup"></a>

## 4. 使用说明：平台管理员配置消息模板与推送端

### 4.1 配置入口

在平台 PC 管理端进入：

```text
消息中心管理
  ├─ 消息模板
  ├─ 推送端
  └─ 消息记录
```

### 4.2 新建模板

在“消息模板”新增或编辑时按下表配置：

| 字段                    | 填写规则                                               | 移动端影响                                                 |
| ----------------------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| 模板编号 `tempNo`       | 大写字母开头，数字、大写字母和下划线组合；创建后不修改 | FLOW 路由和提醒样式依赖该值                                |
| 标题                    | 简短描述消息结果或动作                                 | 列表、顶部提醒、钉钉展示                                   |
| 标题编码                | 不含中文，供国际化解析                                 | OAMS 查询时解析为展示标题                                  |
| 内容                    | 支持 `${name}` 占位符                                  | 列表与外部通知正文                                         |
| 内容编码                | 不含中文                                               | OAMS 查询时解析为展示内容                                  |
| 详情页组件 `showUrl`    | 按消息场景填写；发送时可被本次消息覆盖                 | FLOW 从中解析 `id/commentId`；普通业务从中读取完整移动地址 |
| 类型 `type`             | `1` 讯息；`2` 待办                                     | 决定使用 `hasRead` 还是 `handled`                          |
| 业务类型 `resourceType` | 从 `businessType` 字典选择                             | 决定消息中心分类                                           |
| 图标                    | 从 PC 图标库选择                                       | OAMS 返回模板图标，移动端 FLOW 仍使用统一流程图标          |
| 推送端                  | 按平台约定配置站内投递和外部通道                       | 决定各客户端的列表可见性和外部触达                         |
| 推送端参数              | 按所选终端填写                                         | 只用于对应外部通道                                         |

保存前必须检查：

1. 模板编号没有与现有模板冲突。
2. 类型与业务语义一致。
3. 业务分类存在于当前环境字典。
4. 按目标端配置投递，并使用各端实际查询参数验收可见性。
5. 所有终端必填参数已填写。
6. 内容和标题中的占位符都能由发送方提供。
7. FLOW 模板的 `showUrl` 或发送参数能够提供流程实例 ID。
8. 需跳转的普通业务明确提供移动端目标地址；纯通知遵循 §6.1 的基座阅读约定。

### 4.3 推送端配置

#### `pc`

存量模板中的 `pc` 终端按平台约定维护。需要在移动端显示的消息，先确认模板和记录的投递配置，再用 `listMy?searchPc=false` 验证移动列表。钉钉工作通知按外部通道单独验收。

#### `DingTalkPersonal`（按项目选配）

用途：通过钉钉企业内部应用向个人发送工作通知。

华新客户不允许个人账号方式，因此当前项目不启用、不配置也不验收该通道。以下说明仅供其他明确允许个人工作通知的项目按需使用。

当前发送器读取：

| 参数         | 要求                                        |
| ------------ | ------------------------------------------- |
| `app_key`    | 必填                                        |
| `app_secret` | 必填                                        |
| `agent_id`   | 必填，数字                                  |
| `msgtype`    | 可选，`text` 或 `markdown`，默认 `markdown` |
| `corp_id`    | 配置模型中保留，当前发送主链路未读取        |

如启用该通道，当前实现会直接把 `OaMessage.userNo` 作为钉钉 `userid_list`。仅在工号与钉钉 userid 不一致且项目确需个人通道时，才需要建立服务端账号映射；业务侧不得自行猜测或拼接 userid。

钉钉 token 使用 Redis 缓存和 Redisson 分布式锁，失效时清缓存并重试一次；再次失败后交由 RocketMQ 重试。

若使用原样把 `OaMessage.showUrl` 附到正文的发送器，需要在钉钉渠道组装完整链接，并按实际消息类型设置卡片点击地址。站内消息仍按[移动地址契约](#message-routing-mobile)填写。联调要分别查看两端列表响应和钉钉实际发送的 payload。

#### `DingTalk`

用途：通过群机器人 Webhook 向钉钉群广播。

| 参数          | 要求                                        |
| ------------- | ------------------------------------------- |
| `webhook_url` | 必填                                        |
| `secret`      | 机器人启用加签时填写                        |
| `msgtype`     | 可选，`text` 或 `markdown`，默认 `markdown` |

群机器人不能替代个人待办。它只能证明群内收到广播，不能表达某位用户的待办状态。

### 4.4 终端参数的安全要求

`app_secret`、机器人 Webhook 和签名密钥不得返回 PC 或移动客户端。

当前 OAMS `listMy` 直接返回 `OaMessage` 实体，而实体中的 `detailList` 可能包含模板终端参数；`@ApiModelProperty(hidden=true)` 只隐藏 Swagger 字段，不等于 JSON 脱敏。上线前应使用列表 DTO、`@JsonIgnore` 或服务端字段过滤，确认抓包中不存在：

- `app_secret`
- `webhook_url`
- `secret`
- 外部应用 token 或其它终端凭据

该项涉及敏感凭据保护，建议在启用外部终端前优先核查。

## 5. 使用说明：业务开发如何发送和完成消息

### 5.1 先判断用讯息还是待办

| 判断问题                               | 选择                       |
| -------------------------------------- | -------------------------- |
| 用户只需知道结果，不需要在系统完成动作 | `type=1` 讯息              |
| 用户必须审批、确认、补录或处理业务     | `type=2` 待办              |
| 流程平台生成审批任务                   | 使用既有 `FLOW_COMMENTS`   |
| 流程被驳回且发起人需要重新提交         | 使用既有 `FLOW_REFUSE`     |
| 流程通过、撤回、抄送等结果通知         | 使用对应 `FLOW_*` 讯息模板 |

不要用“标题里写了待办”代替 `type=2`，也不要把普通结果通知配置为待办。

### 5.2 推荐 Java 调用

业务服务优先依赖 `MessageServiceUtil`，由它调用 `RemoteOaMessageService`：

```java
messageServiceUtil.send(
    new OaMessageBuilder()
        .setTempNo("BUSINESS_TASK_TODO")
        .setUserNo(approverUserNo)
        .setContentMap(Maps.of(
            "businessNo", workLicenseNo,
            "applicantName", applicantName
        ))
        .setShowUrl("/mbase/example/task/detail?id=" + businessId)
        .setRelativeId(businessId)
        .setRelativeType(DefaultMsgRelativeType.DEFAULT)
);
```

多人发送：

```java
messageServiceUtil.send(
    new OaMessageBuilder()
        .setTempNo("BUSINESS_ALERT_NOTICE")
        .setContentMap(Maps.of("alarmNo", alarmNo))
        .setRelativeId(alarmId)
        .setRelativeType(DefaultMsgRelativeType.DEFAULT),
    receiverUserNos
);
```

说明：

- 模板已经定义的标题、内容、类型、业务分类和推送端会自动复制到消息。
- Builder 中的非空字段覆盖模板值。
- `contentMap/titleMap` 替换 `${key}` 占位符。
- `userNo/userNos` 决定接收人。
- `relativeId + relativeType` 是后续完成、删除和转办消息的业务关联键。
- `terminals` 通常由模板决定；只有明确的临时场景才在 Builder 覆盖。

### 5.3 直接接口

Feign 最终调用：

```http
POST /oams/oaMessage/send
Content-Type: application/json
```

标准 Builder 请求示例：

```json
{
  "tempNo": "BUSINESS_TASK_TODO",
  "userNo": "test_user_001",
  "contentMap": {
    "businessNo": "WL-20260723-001",
    "applicantName": "张三"
  },
  "showUrl": "/mbase/example/task/detail?id=123",
  "relativeId": "123",
  "relativeType": 1
}
```

优先使用 Feign/`MessageServiceUtil`，避免业务服务自行拼 OAMS 网关地址。

### 5.4 待办完成

业务动作成功后调用：

```java
messageServiceUtil.finish(businessId, DefaultMsgRelativeType.DEFAULT);
```

对应 OAMS：

```http
POST /oams/oaMessage/finish?relativeId={businessId}&relativeType={relativeType}
```

完成动作必须放在业务事务成功之后。建议：

1. 业务数据先成功落库。
2. 再发送完成消息或调用 `finish`。
3. 失败时记录补偿任务或通过事件最终一致。
4. 不允许前端在“打开详情”时直接调用 `finishBatch`。

### 5.5 取消、作废与转办

业务记录取消或作废：

```java
messageServiceUtil.remove(businessId, DefaultMsgRelativeType.DEFAULT);
```

待办转给新处理人：

```java
messageServiceUtil.updateUserNo(
    relativeIds,
    DefaultMsgRelativeType.DEFAULT,
    newUserNo,
    originalUserNo
);
```

转办时必须同时更新业务权限，不能只修改消息接收人。

### 5.6 幂等要求

当前 OAMS `send` 未在 Builder 中提供显式幂等键。业务侧应避免事件重放造成重复消息，推荐至少做到一项：

- 使用业务事件表记录“模板编码 + 接收人 + 业务 ID”发送结果。
- 发送前按业务状态判断是否已产生同类消息。
- MQ 或定时补偿时使用唯一业务事件 ID 去重。
- 对流程消息沿用唯一 `commentId` 作为 `relativeId`。

## 6. 移动端地址与消息路由契约

<a id="message-routing-mobile"></a>

### 6.1 站内入口按哪个字段跳转

| 消息或入口 | 实际读取 | 示例 |
| --- | --- | --- |
| 纯通知（环保环境质量报警） | 非 `FLOW_*`、`type=1`，`showUrl` 缺省、为 `null` 或空白 | `EP_QUALITY_ALARM_PLUS` 提供 `title/content`，由基座展开正文 |
| 普通业务通知或待办（环保隐患排查任务） | 非 `FLOW_*`，用消息 `showUrl` | `EP_DANGER_CHECK_TASK` 填 `/mbase/hb/ep/hazard/rectification`，进入任务页面 |
| 平台审批消息 | `FLOW_*` 优先分流，解析消息 `showUrl` 中的流程参数 | `flowHandle?commentId=234567&id=123456` |
| 审批详情的「业务页面」 | 审批响应 `flowInstance.mobileBusinessUrl` | `/mbase/sb/purchaseRequest?id=123456` |
| 普通消息的 PC 地址 | 发送时独立配置 `pcShowUrl`，按实际 PC 查询结果验收 | PC 页面或组件地址 |

两类移动业务地址采用 `/mbase/<应用前缀>/<实际移动路由>?<业务参数>`，也可使用当前环境的同源绝对地址。前缀须命中门户已启用的子应用，路由和参数由子应用定义。打到任务列表可按页面契约省略 ID，直达指定单据时要带业务主键。基座进入子应用时注入或覆盖 `portal_token`、`from=portal` 等上下文，并按会话补充 `user_id/companyId`。发送方只填业务参数。

环保待办的站内发送示例，保留实际接收人及关联标识，完成任务后按同一关联标识回写已办。钉钉卡片地址另按[钉钉业务直达](#message-dingtalk-entry)生成。

```json
{
  "tempNo": "EP_DANGER_CHECK_TASK",
  "type": 2,
  "showUrl": "/mbase/hb/ep/hazard/rectification"
}
```

示例为移动列表响应的关键字段。发送时沿用项目 SDK 的 `setTempNo` 和 `setShowUrl`。

站内泛微消息按已有代理接入识别。例如 `resourceType=1001` 且 `showUrl=/sp/workflow/flowpage/view/123456` 时，基座用当前环境的 `/weaver/sp/workflow/flowpage/view/123456` 作为免登后的业务目标。该路径不走普通子应用前缀匹配。前提是移动列表能查到这条消息。

如果环保待办只在响应里返回 `mobileBusinessUrl`，核对发消息时是否设置了 `showUrl`。纯通知用上表的正文规则，待办缺地址或普通消息地址格式错误时显示配置诊断。

<details>
<summary>纯通知的正文、标读和验收</summary>

列表和顶部提醒共用正文弹窗，从当前消息记录获取标题、分类、发布时间和完整纯文本。连续字段、正文与补充说明保留原文顺序，对明确字段行及已知报警模板字段格式化。弹窗支持复制、长文本换行和独立滚动，短通知随内容收拢，长通知始终保留关闭和操作区。切换消息后回到正文顶部。

纯通知先展示，`readBatch` 成功后更新已读，失败可重试。计数刷新失败时保留已成功的阅读状态，账号或公司切换后忽略旧回调。有地址的普通通知在导航成功后标读，配置错误或导航失败时保留原状态。打开待办后仍需办理才会变成已办。

验收覆盖长标题、超长正文、百项字段、小屏、横屏和标读失败重试。钉钉外部纯通知直达现阶段定位到列表，具体通知由用户点开阅读。

</details>

### 6.2 发起流程地址、返回参数和 PC 地址

- `mobileBusinessUrl` 写入最终发给流程服务的发起请求，由流程服务持久化，审批详情返回 `flowInstance.mobileBusinessUrl`。只有 PC 的 `businessUrl` 时，基座审批仍可办理，完整移动业务页入口需要补齐移动地址。后端示例见[集成文档](./integration#message-publish)。
- `returnUrl` 供存量流程深链和基座内部导航透传，沿用原有编码及校验。普通消息发送和流程发起仍使用各自的地址字段。审批「业务页面」取流程实例地址。
- 普通消息的移动 `showUrl` 使用公开路由。PC 地址按真实菜单或组件契约设置 `pcShowUrl`。部分 PC 客户端读取查询响应中的 `showUrl`，联调时应验证平台是否完成两端字段映射。

### 6.3 新增子应用

新增消息可直达子应用时必须同步：

1. 在 `src/config/portal-apps.ts` 注册 `id/name/mpPath/url/roles/enabled`。
2. 在 `public/relay.html` 的 `APP_PATHS` 增加相同 `mpPath`。
3. 确认子应用可接收 `portal_token/from/user_id/companyId`。
4. 子应用后端用 token 校验用户对 `companyId` 的权限，不信任 URL 参数本身。
5. 分别验收普通消息 `showUrl`、审批业务页面 `mobileBusinessUrl`，以及钉钉 FLOW 深链/`redirect_url`；内部 `returnUrl` 的透传和返回行为也应回归。

只改 `portal-apps.ts` 不改 `relay.html` 时，基座内部可打开，钉钉静态中转页仍会拦截。

<a id="message-route-history"></a>

### 6.4 子应用独立部署时的域名映射与刷新

运维配置的目标是让门户域名上的 `/mbase/<应用前缀>/...` 返回**该子应用**。例如设备站点可以单独部署，门户用户访问和消息配置仍统一使用 `https://ytiop-sit.walsin.com.cn/mbase/sb/...`。

1. 在门户网关将 `/mbase/sb/` 映射到设备站点。同机可用静态路径，独立域名可用反向代理。浏览器继续使用门户域名和应用前缀，保留路径和查询参数。若返回 `302` 把浏览器送去独立子域名，基座与钉钉的同源校验、免登传递和容器内加载都可能受影响。
2. 子应用的构建资源基路径、Router history base 与公开前缀对齐。直接访问或刷新 `/mbase/sb/purchaseRequest?id=123456` 时，网关回退到设备应用自己的 `/mbase/sb/index.html`。按部署确认静态资源和 API 的匹配规则，避免把资源或接口错误包装成页面 HTML。
3. 检查首次响应、最终地址和 HTML 的脚本路径。首页和详情应加载同一个设备应用入口，脚本资源应来自 `/mbase/sb/assets/...`。看到 HTTP 200 但引用的是 PC 门户资源，仍要修网关。设备应用 HTML 正确但显示「页面丢失」时，继续查 Vue Router 和参数。
4. 最后从消息中心容器打开。子应用若有 `Content-Security-Policy` 的 `frame-ancestors` 或 `X-Frame-Options` 限制，按部署策略允许门户嵌入，并用真实用户确认免登、公司和单据权限。参考[基座部署示例](./integration#105-nginx-配置示例)和 [Vue Router History 模式](https://router.vuejs.org/guide/essentials/history-mode.html)。

**设备现场现象**。SIT 早期直达设备深链时，网关返回了 PC 门户的 HTML，钉钉容器随后进入 Microsoft 登录并报 `ERR_BLOCKED_BY_RESPONSE`。运维修正回退后，旧 `.vue` 地址已经可以加载设备应用资源，但设备应用仍显示「页面丢失」。前者查网关回退，后者查审批实例保存的地址和设备路由。正确配置见[设备案例](#message-route-device-example)。

## 7. FLOW 审批消息

### 7.1 PC 与移动共用的 `showUrl`

流程服务当前发送格式：

```text
待处理：flowHandle?commentId={commentId}&handled=0&id={instanceId}
只读：  flowViewer?id={instanceId}
```

PC 端按 `flowHandle/flowViewer` 加载不同组件；移动端解析：

- `id`：流程实例 ID。
- `commentId`：审批意见 / 待办 ID。
- `flowMode=handle|view`：由显式参数、`showUrl` 最后一段或模板默认值推导。

### 7.2 模板策略

| 模板                 | 当前移动端默认模式 | 主要行为                               |
| -------------------- | ------------------ | -------------------------------------- |
| `FLOW_COMMENTS`      | `handle`           | 待审批、沟通参与、加签或转审后的新待办 |
| `FLOW_REFUSE`        | `handle`           | 发起人查看驳回并在满足条件时重新发起   |
| `FLOW_PASS`          | `view`             | 查看已通过流程                         |
| `FLOW_RECALL`        | `view`             | 查看撤回结果；缺实例 ID 时提示配置错误 |
| `FLOW_CC`            | `view`             | 只读查看                               |
| `FLOW_OTHERS_PASS`   | `view`             | 只读查看                               |
| `FLOW_OTHERS_REFUSE` | `view`             | 只读查看                               |
| 其它 `FLOW_*`        | `view`             | 有实例 ID 则查看详情，否则提示配置错误 |

当前 `flow-message.ts` 将所有 `FLOW_*` 视为可读审批详情，不再按标题猜页面。

### 7.3 审批详情

处理模式调用：

```http
GET /flow/flowComment/getFlowCommentInfo?id={instanceId}&commentId={commentId}
```

只读模式调用：

```http
GET /flow/flowComment/getFlowInfo?instanceId={instanceId}
```

页面分为：

- 当前审批：只读流程参数摘要、独立发起记录、逐条审批意见、审批路线和沟通状态。
- 历史驳回：仅 `versions.length > 1` 时显示页签，按版本加载历史；当前节点 `backs` 独立展示在当前审批，角标只统计历史版本。
- 详细信息：仅 H5/钉钉显式接入只读内嵌协议的移动业务页显示独立页签；其他场景在当前审批保留只读摘要和可用业务页面入口，不显示内容重复的详情页签。

人员统一显示为 `姓名(账号)`。人员查询失败时保留账号，不阻断流程详情。

#### 7.3.1 是否必须进入子应用查看业务数据

不必须。移动审批采用“基座承载通用审批，子应用承载领域业务”的分层方式，应按业务复杂度选择：

| 场景                                                     | 推荐呈现方式                                         | 是否需要 `mobileBusinessUrl` |
| -------------------------------------------------------- | ---------------------------------------------------- | ---------------------------- |
| 只需流程名称、申请人、时间、审批路线和审批操作           | 全部由基座审批详情呈现                               | 否                           |
| 还需查看少量、稳定的业务摘要，例如金额、供应商、单据编号 | 将摘要写入流程 `params`，直接在基座呈现              | 否                           |
| 包含明细表、附件、图片、复杂表单或需要查看实时业务状态   | 基座呈现摘要；已适配页面内嵌只读详情，旧页面保留跳转 | 是                           |
| 需要继续办理领域业务，而不仅是通过、驳回等流程动作       | 进入子应用业务页面                                   | 是                           |

因此，“业务页面”是按需提供的增强入口，不是审批详情成立的前提。简单审批应尽量在基座内完成；复杂审批不应把整张业务表、明细列表或附件内容复制进流程参数。

当前分层是推荐实践，原因如下：

- 基座只依赖流程标准契约，可以稳定服务不同业务域，不需要逐个调用环保、安全、设备等领域接口。
- 流程参数是发起时的审批摘要和快照；子应用页面可以展示完整、实时的业务数据，两者用途不同。
- 领域接口、字段、附件和权限变化由对应子应用独立发布，不会迫使基座跟随每个业务版本修改。
- 子应用负责校验当前用户是否为流程参与人或具备业务查看权限，基座不能因为拿到业务 ID 就绕过领域权限。

不推荐让基座根据模板编码、流程名称或业务类型硬编码领域接口，也不推荐把 PC 组件名、低代码组件标识或 `lowcode?...` 当作移动业务地址。若未来确需在基座内呈现更丰富的通用内容，应另行定义受控、版本化的结构化详情协议，而不是允许业务注入任意组件。

#### 7.3.2 三类地址和数据不要混用

FLOW 消息从消息中心到业务单据共分三层：

```text
OAMS 审批消息 showUrl
  -> 基座解析 instanceId/commentId，进入内置审批详情
  -> 流程接口返回 paramTemplate + params，呈现审批业务摘要
  -> flowInstance.mobileBusinessUrl：H5 显式接入后内嵌完整只读详情，其他情况保留业务页入口
```

| 契约                             | 产生方               | 作用                                             | 典型内容                             |
| -------------------------------- | -------------------- | ------------------------------------------------ | ------------------------------------ |
| 消息 `showUrl`                   | 流程消息发送方       | 定位流程实例和待办，使消息进入基座审批详情       | `flowHandle?commentId=...&id=...`    |
| `paramTemplate/params`           | 流程模板与流程发起方 | 在基座内展示稳定的只读审批摘要；不向业务单据写值 | `{ code: "amount", value: "1000" }`  |
| `flowInstance.mobileBusinessUrl` | 业务流程发起方       | 打开子应用中的完整移动业务单据                   | `/mbase/example/order/detail?id=...` |
| `flowInstance.businessUrl`       | 业务流程发起方       | PC 详情地址；不作为移动审批业务页面兜底          | PC 页面或组件地址                    |

审批消息已经进入基座，只能证明第一层正确；它不会让流程引擎自动读取任意业务数据库，也不会自动生成子应用详情页。业务摘要和完整业务页应分别完成第二、第三层契约。

#### 7.3.3 流程模板和发起端接入要求

需要在基座中直接展示的每个摘要字段，都必须同时满足：

1. 流程模板“参数配置”中存在稳定且唯一的参数编码。
2. 发起流程时，`params` 中存在完全相同的 `code` 并带有实际值；编码区分大小写。
3. 复杂对象、明细数组和附件不直接塞入 `params`，改由移动业务页面查询。
4. 若模板中配置了 `businessId` 并希望页面显示该行，除实例级 `businessId` 外，仍应在 `params` 中传入同名值。

推荐的流程发起数据如下；字段名以实际流程服务契约为准：

```json
{
  "templateSn": "BUSINESS_APPROVAL",
  "businessId": "123456",
  "businessType": 1,
  "flowName": "业务审批",
  "businessUrl": "PC端原有详情地址",
  "mobileBusinessUrl": "/mbase/example/order/detail?id=123456",
  "params": [
    { "code": "businessId", "value": "123456" },
    { "code": "orderNo", "value": "ORDER-20260914001" },
    { "code": "amount", "value": "1000" },
    { "code": "applicantDept", "value": "生产部" }
  ]
}
```

业务系统如果只向自己的 `startFlow` 接口传业务 ID，则该业务服务端必须查询业务记录，并负责组装上述流程实例字段和 `params`；基座不会反向调用业务接口补齐这些数据。

`mobileBusinessUrl` 只有满足以下条件才有效：

- 对应子应用已经实现可直接访问的移动端详情路由，并能根据业务 ID 加载指定单据。
- 使用同源 `http/https` 地址，或以 `/` 开头的相对地址。
- URL 路径命中 `src/config/portal-apps.ts` 中已启用应用的 `mpPath`。
- 流程服务已将该字段正确持久化，并由审批详情接口原样返回。
- 子应用后端使用 token 和公司上下文校验访问权限；无业务菜单权限但属于流程参与人的场景，应有明确的只读授权策略。

流程模板或发起逻辑调整后只自然影响新流程。历史实例缺少的 `params/mobileBusinessUrl` 不会自动补齐，应使用新发起实例验收；如必须支持历史记录，由流程或业务服务端制定受控的数据补齐方案。

<a id="message-route-device-example"></a>

#### 7.3.4 设备请购案例与审批联调

设备子应用在 `FlowRoutes` 中把 `purchaseRequest.vue` 注册为 `/purchaseRequest`，把 `purchasePlan.vue` 注册为 `/purchasePlan`。以 `/mbase/sb/` 为部署前缀，业务后端按下表写入发起流程请求。示例中的 `123456` 代表设备单据主键。

| 场景 | 错误写法 | `mobileBusinessUrl` 写法 |
| --- | --- | --- |
| 备件请购单 | `/mbase/sb/flow/detail/Business/purchaseRequest.vue?id=123456` | `/mbase/sb/purchaseRequest?id=123456` |
| 备件请购计划 | `/mbase/sb/flow/detail/Business/purchasePlan.vue?id=123456` | `/mbase/sb/purchasePlan?id=123456` |

路由中的 `component` 指向源码文件，公开 URL 由路由的 `path` 和部署前缀组成。该设备组件的直接挂载还需把 `route.query.id` 映射给组件读取的 `data.id`，或由组件自己读取查询参数。能进入组件但单据没加载时，检查页面请求是否实际拿到了业务主键。

处理模式用 `GET /flow/flowComment/getFlowCommentInfo?id={instanceId}&commentId={commentId}`，只读模式用 `GET /flow/flowComment/getFlowInfo?instanceId={instanceId}`。对新发起实例，依次核对：

1. 消息 `showUrl` 的流程实例 ID 和待办 ID 能进入正确审批详情。
2. 最终发起请求与审批响应的 `flowInstance.mobileBusinessUrl` 一致，`flowInstance.businessUrl` 保留 PC 地址。旧审批实例若仍返回旧路径，由业务或流程服务检查历史记录。
3. `paramTemplate` 与 `params` 含同名参数，摘要显示预期值。完整业务页使用 `flowInstance.businessId` 对应的业务单据，验证路由、鉴权和容器返回。

其他审批异常按[跳转排障表](#message-troubleshooting)检查。

### 7.4 处理按钮的真实判断

页面可处理必须同时满足：

```text
flowMode = handle
AND 详情接口 handle = true
AND flowComment.handled != true
AND 页面不在加载中
```

在此基础上：

- 当前为起始节点、不是加签意见且没有沟通中任务：显示“重新发起”。
- 普通审批节点：显示“通过 / 驳回”，并可发起沟通、加签、转审。
- 沟通中：发起人可取消沟通；待反馈的沟通参与人可提交意见。
- 已处理、后端无权限、只读模式均不显示审批意见处理按钮。作废为独立的实例动作：平台流程发起人、明确允许状态且非 `canDrop=false` 时可见，最终由后端校验；不要求持有待办 commentId。正常完成、撤回、作废均停止原审批意见办理。

因此不能再用“只有 `FLOW_COMMENTS` 才有按钮”作为判断；最终以模板模式、后端 `handle` 和意见处理状态共同决定。

### 7.5 审批动作

| 动作         | 校验                                             | 接口                                                 |
| ------------ | ------------------------------------------------ | ---------------------------------------------------- |
| 通过         | 意见必填；支持“同意 / 已核实”                    | `PUT /flow/flowComment/approve`                      |
| 驳回         | 意见必填                                         | `PUT /flow/flowComment/refuse`                       |
| 重新发起     | 意见必填；复用通过接口，摘要保持只读、`marks=[]` | `PUT /flow/flowComment/approve`                      |
| 发起沟通     | 至少选择一人；意见必填                           | `POST /flow/flowInstanceCommentTalk/startTalk`       |
| 提交沟通意见 | 意见必填                                         | `POST /flow/flowInstanceCommentTalk/commitTalk`      |
| 取消沟通     | 二次确认                                         | `POST /flow/flowInstanceCommentTalk/cancelTalk`      |
| 加签         | 可多选；意见必填                                 | `POST /flow/flowInstance/addSignature`               |
| 转审         | 单选；意见必填                                   | `PUT /flow/flowComment/relay`                        |
| 作废         | 发起人及实例状态校验、二次确认                   | `DELETE /flow/flowInstance/drop?flowId={instanceId}` |

动作成功后：

- 已打开过消息中心时刷新列表与计数。
- 驳回且存在 `returnUrl` 时，可在短暂提示后进入业务子应用。
- 消息中心刷新失败不回滚已成功的审批动作。

### 7.6 完整业务详情与可选显示元数据

基座不内置领域字典。`params[].displayValue` 或 `paramTemplate[].options` 明确提供显示文本时用于只读展示；明确识别为枚举但无法翻译的编码（含作业级别）隐藏，普通数字、日期及已有中文保留。通过、驳回及重新发起均不修改摘要字段，提交 `marks=[]`。完整业务详情、领域字典、附件与明细由子应用维护。

H5/钉钉内嵌需在可信 `mobileBusinessUrl` 加入唯一 `portal_embed=approval-detail`，业务实现 `portal_readonly=1` 对应的只读嵌入模式，并在完成业务加载后上报既有 `page:state` v1 就绪状态。未显式适配的旧页面、App/小程序保留原业务页打开方式。基座复用免登和环境协议，严格验证 iframe 来源与窗口；页面隐藏、身份或公司变更、卸载后清理 iframe 和异步任务。15 秒未就绪、无权限及不可用有明确兜底，不承诺任意旧页面可直接内嵌。

当前可信内嵌页上报会话失效时仅显示重载提示，不退出门户；旧 iframe 的迟到错误不会覆盖新页面。基座及纯通知弹窗隐藏原生滚动条，使用轻量滑动提示。子应用可按集成文档引入仅在内嵌路由生效的滚动样式，不改变独立业务页布局。

字段示例、接入协议及验收见[集成文档：审批摘要、完整详情与作废闭环](./integration#审批摘要完整详情与作废闭环v37)。

### 7.7 作废后的消息闭环边界

作废接口成功确认后，基座停止办理并重新获取只读流程详情、已初始化的消息列表和计数。刷新失败单独提示，重试只读刷新；消息页重新显示时也刷新列表，覆盖 PC 等其他终端操作后的旧缓存。基座不自行把消息 `handled` 改成已办，不将 `type=1` 通知改为待办。

写响应异常先只读核对终态，不自动重发作废；成功回执早于读取同步时，标题、当前节点和时间线保持一致。快速切换分类、状态或搜索，以及账号/公司切换时，迟到列表与计数不得覆盖当前数据；已失效的分页请求也不能回退新筛选页码或提前清除其加载态。

平台仍须保证当前部署的作废接口同步流程实例、活动任务、业务回调，以及同实例关联的 `type=2` 未办消息；钉钉待办如已接入也须同步终结并可补偿。前端接口接入、模拟回归和构建不等于这条服务端链路已在 SIT/真机验收。应对同一实例执行 PC/移动作废、重新进入消息中心、旧消息重开、跨端并发及回写失败补偿验证。

## 8. 钉钉消息直达

<a id="message-dingtalk-entry"></a>

### 8.1 普通业务消息

先确定钉钉通知点击后是进消息列表，还是直接打开业务。下面的完整中转链接以 SIT 为例。分类 `1` 和 `2` 使用该部署的业务分类键，其他环境按实际字典核对。

| 场景 | `/mbase/relay.html` 参数 | 钉钉点击结果 |
| --- | --- | --- |
| 纯通知，只定位消息中心 | `target=message&resourceType=1&messageType=1` | 通用业务 → 未读，用户在列表点开正文 |
| 有页面的普通业务通知 | `redirect_url=<编码后的子应用完整URL>&resourceType=1&messageType=1` | 打开业务页，关闭回通用业务 → 未读 |
| 环保隐患排查任务 | `redirect_url=<编码后的子应用完整URL>&resourceType=1&messageType=2` | 打开环保任务页面，关闭回通用业务 → 待办 |

纯通知的完整中转链接：

```text
https://ytiop-sit.walsin.com.cn/mbase/relay.html?target=message&resourceType=1&messageType=1
```

环保待办的完整中转链接：

```text
https://ytiop-sit.walsin.com.cn/mbase/relay.html?redirect_url=https%3A%2F%2Fytiop-sit.walsin.com.cn%2Fmbase%2Fhb%2Fep%2Fhazard%2Frectification&resourceType=1&messageType=2
```

**现场例子**。钉钉纯文本正文里显示了 `/mbase/hb/ep/hazard/rectification`，点击无跳转。保留站内 `showUrl`，在钉钉侧使用可点击的卡片并把中转链接或钉钉深链放进该类型的点击地址字段。例如使用钉钉 `link` 消息时填写 `msg.link.messageUrl`。验收以实际送达卡片的点击地址为准。将 `/mbase/pages/message/index` 放进中转页 `redirect_url` 会被当成子应用目标校验，应用前缀匹配失败，最终回工作台。进消息中心使用上面的 `target=message`。

### 8.2 `FLOW_COMMENTS`

**平台审批待办**的完整 SIT 中转链接，三个 ID 均为示例值：

```text
https://ytiop-sit.walsin.com.cn/mbase/relay.html?target=flow&provider=platform&templateCode=FLOW_COMMENTS&id=123456&commentId=234567&messageId=345678&resourceType=2&messageType=2
```

| 参数 | 用途 |
| --- | --- |
| `target=flow`、`provider=platform` | 明确基座流程入口和提供方。结果通知按模板用实例 ID 只读查看 |
| `templateCode` | 流程模板编码。待办用 `FLOW_COMMENTS` |
| `id`、`commentId` | 分别是流程实例 ID、当前待办 ID。处理模式均须提供 |
| `messageId` | 推荐提供，用于关联 OAMS 消息 |
| `returnUrl`、`businessType` | 存量链接按[安全域过渡规则](#message-dingtalk-legacy)保留，按需编码透传原业务地址 |

审批详情中配置完整移动业务页仍以 `flowInstance.mobileBusinessUrl` 为准。中转页交由基座统一处理流程分流和参数校验。

### 8.3 钉钉外层协议、编码与返回位置

已配置钉钉企业内部 H5 微应用深链的渠道，在上述 HTTPS 中转链接外包一层 `dingtalk://`。钉钉外层使用 `redirect_url`，其值是整个中转链接。 `target=message`、`target=flow` 和分类、状态参数由 mbase 的 `relay.html` 解释。企业 ID、微应用 ID 和门户域名须对应实际环境。参考[钉钉 API 的工作通知跳转协议](https://dingtalk.apifox.cn/doc-3549820)。

```js
function buildDingTalkTaskLink(corpId, agentId) {
  const origin = 'https://ytiop-sit.walsin.com.cn'
  const business = new URL('/mbase/hb/ep/hazard/rectification', origin)
  const relay = new URL('/mbase/relay.html', origin)
  relay.searchParams.set('redirect_url', business.href)
  relay.searchParams.set('resourceType', '1')
  relay.searchParams.set('messageType', '2')

  return 'dingtalk://dingtalkclient/action/openapp?' + new URLSearchParams({
    corpid: corpId,
    container_type: 'work_platform',
    app_id: '0_' + agentId,
    redirect_type: 'jump',
    redirect_url: relay.href,
  }).toString()
}
```

`URLSearchParams` 接收原始值并负责当前层编码。查看最终深链时，解析外层一次应得到 HTTPS 中转地址，再解析中转页的 `redirect_url` 一次应得到原始业务地址。外层中的 `%25` 可以来自已编码的内层参数。若外层解析一次后仍只得到 `https%3A%2F%2F...`，检查是否重复编码了同一层。

**返回位置**。中转页校验同源业务地址及 `APP_PATHS`。免登和公司加载成功后，基座先建立消息列表，再打开业务页或审批。使用门户返回或关闭业务容器，回到对应分类和状态并重取列表。从站内打开保留原搜索与日期筛选。外部链接进入时按链接定位并使用新的筛选上下文。刷新丢失导航栈时基座按上下文恢复消息中心，切换账号或公司后停止旧导航。钉钉原生「×」关闭整个微应用。

| 中转参数 | 选中规则 |
| --- | --- |
| `resourceType` | 当前部署的字典 `strKey`。不在字典时回「全部」。流程域的 `businessType` 不参与分类 |
| `messageType=1` | 通知，默认「未读」，`messageStatus` 可选 `unread/read` |
| `messageType=2` | 待办，默认「待办」，`messageStatus` 可选 `todo/done` |
| 未传有效 `messageType` | 可使用任一有效 `messageStatus`。缺有效状态时按旧链接规则定位 |
| 旧链接未传定位参数 | 普通链接回「全部 → 未读」。旧流程默认审批分类 `2`，`FLOW_COMMENTS/FLOW_REFUSE` 回待办，其余回未读 |

纯通知的 `target=message` 进入列表。当前外部入口没有普通通知按 ID 自动打开正文的查询契约。站内和外部入口的完整集成要点见[基座集成文档](./integration#messages)。

<a id="message-dingtalk-legacy"></a>

### 8.4 当前安全域过渡

| 条件                             | 临时目标                     |
| -------------------------------- | ---------------------------- |
| `FLOW_COMMENTS&businessType=101` | `/mbase/aq/message?tab=todo` |
| `FLOW_REFUSE&businessType=101`   | `/mbase/aq/ehs/work-license` |

外部安全域链接优先按上表打开，门户返回仍回消息中心对应页签。其它历史非 `FLOW_COMMENTS` 链接缺流程参数时沿用原 `returnUrl`。该规则仅适用于存量链接。

## 9. 架构与代码职责

### 9.1 分层

```text
业务服务
  -> OAMS 模板 / 消息记录 / 状态
  -> /listMy
  -> message store
  -> 消息中心页面
      ├─ FLOW -> 移动审批详情
      └─ 普通业务 -> 已注册子应用 webview

OAMS
  -> RocketMQ 终端主题
      ├─ DingTalkPersonal
      ├─ DingTalk
      └─ WeCom

基座前台轮询
  -> 独立查询计数、未读通知及未处理待办
  -> 消息 ID 去重
  -> 顶部提醒
  -> 复用 message-router
```

### 9.2 移动端模块

| 模块                                              | 职责                                                       |
| ------------------------------------------------- | ---------------------------------------------------------- |
| `src/pages/message/index.vue`                     | 消息列表、分类、状态、搜索、日期、批量、置顶和配置错误诊断 |
| `src/stores/modules/message.ts`                   | 列表、分页、计数、筛选和状态动作                           |
| `src/api/modules/message.ts`                      | OAMS 消息接口                                              |
| `src/utils/message-router.ts`                     | 消息中心与顶部提醒的统一点击入口                           |
| `src/utils/flow-message.ts`                       | FLOW 参数、模式、审批路由和临时规则                        |
| `src/pages/approval/detail/index.vue`             | 移动审批详情、历史、沟通、加签、转审和重新发起             |
| `src/api/modules/approval.ts`                     | 审批详情和动作接口                                         |
| `src/api/modules/user.ts`                         | 人员查询与姓名解析                                         |
| `src/utils/portal-redirect.ts`                    | 同源校验、应用匹配、门户参数注入                           |
| `src/config/portal-apps.ts`                       | 子应用注册表                                               |
| `src/services/message-reminder.ts`                | 前台轮询、基线、去重和退避                                 |
| `src/stores/modules/message-reminder.ts`          | 顶部提醒队列                                               |
| `src/components/global/C_MessageNotice/index.vue` | 顶部提醒展示和点击                                         |
| `src/utils/dingtalk-redirect.ts`                  | 钉钉参数捕获、SSO 后消费和跳转                             |
| `public/relay.html`                               | 钉钉静态中转、第一层白名单和 FLOW 分流                     |

### 9.3 PC 端能力边界

| 能力            | 职责                                                         |
| --------------- | ------------------------------------------------------------ |
| 消息模板管理    | 维护模板、业务类型、消息类型、图标、推送端及参数             |
| 推送端管理      | 维护站内、钉钉等终端及其参数定义                             |
| PC 消息中心     | 展示业务分类和未读、已读、待办、已办四类状态                 |
| PC 消息详情加载 | 按 `showUrl` 打开 `flowHandle/flowViewer` 等已注册的详情组件 |

### 9.4 OAMS 关键行为

- 发送时先读取模板，再由 Builder 非空值覆盖。
- 每个接收人生成一条消息记录。
- 模板终端参数与本次 `detailList` 合并，本次值覆盖模板值。
- 待办初始化为 `handled=false, hasRead=null`。
- 讯息初始化为 `hasRead=false, handled=null`。
- 消息记录先保存，再异步投递外部终端。
- `/listMy` 查询当前登录人的消息。移动端固定传 `searchPc=false`，查询口径见[集成文档的接口表](./integration#message-api)。
- 列表层将国际化编码解析为实际标题与内容。

### 9.5 站内提醒与外部触达

站内轻提醒使用前台轮询。后台触达通过已配置的钉钉通道验证，业务消息以 OAMS 列表为准。提醒设置和联调步骤见[集成文档](./integration#统一消息提醒接入)。

### 9.6 业务接入约定与兼容策略

业务继续通过 OAMS 发送消息并回写状态，基座统一展示和提醒。

| 接入项     | 业务侧要求                                                                                      | 基座处理                                                           |
| ---------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 平台消息   | 按目标端配置投递，为每位接收人生成稳定消息 `id`                                                 | 列表和提醒按消息 ID 识别记录                                       |
| 阅读或办理 | 普通通知使用 `type=1`，业务待办使用 `type=2`                                                    | 提醒弹出不改变状态；阅读和办理仍分开处理                           |
| 点击目标   | FLOW 延续流程参数；需跳转的普通消息提供可信 `showUrl`；非 FLOW 的 `type=1` 无地址通知在基座阅读 | 复用现有消息路由、权限和公司上下文；PC 地址不作为移动兜底          |
| 应用归属   | 按需提供 `appCode`，值为 `portal-apps.ts` 中的应用 ID；也可由移动 `showUrl` 识别                | 用于设备按应用提醒设置；缺失或未知时按全局设置提醒，不拒绝存量消息 |
| 业务完成   | 业务服务在成功完成、撤销、转办后，按平台约定更新关联消息和接收人                                | 列表刷新只读取真实结果，不由前端点击自动伪造已办                   |
| 钉钉触达   | 平台按客户确认的通道和账号映射发送，配置正确的移动点击链接                                      | 保留免登、参数恢复与原有安全域过渡规则，待迁移验收后再统一切换     |

存量 `businessType=101` 钉钉链接按[安全域兼容规则](#_8-4-当前安全域过渡)联调。新链接按第 8 节配置，切换旧入口前验证存量待办和历史消息仍可访问。

## 10. 使用说明：测试与业务验收

### 10.1 测试前准备

为每个场景准备：

- 一个测试模板。
- 一个接收用户；仅在允许并启用个人通道的项目中准备对应钉钉 userid。
- 一条 `type=1` 讯息。
- 一条 `type=2` 待办。
- 一条 `FLOW_COMMENTS`。
- 一条 `FLOW_REFUSE`。
- 一条只读 `FLOW_PASS`。
- 一个合法子应用地址。
- 一个缺参数或未注册地址的异常消息。

保留以下证据：

- 发送请求或业务事件 ID。
- `oa_message.id`、`tempNo`、`relativeId`、`terminals`。
- `/listMy` 响应。
- PC 和移动页面截图。
- 处理前后四状态计数。
- 钉钉消息截图和 OAMS/RocketMQ 日志。

### 10.2 核心主链路

| 编号    | 场景      | 操作                             | 预期                                 |
| ------- | --------- | -------------------------------- | ------------------------------------ |
| CORE-01 | 讯息发送  | 发送 `type=1`                    | PC 与移动未读均出现，钉钉按配置送达  |
| CORE-02 | 讯息阅读  | 从移动端打开                     | `hasRead` 变为 1，未读减 1，待办不变 |
| CORE-03 | 待办查看  | 打开 `type=2`                    | 仍为 `handled=0`                     |
| CORE-04 | 待办完成  | 在业务页完成并调用 `finish`      | 待办减 1，已办加 1                   |
| CORE-05 | FLOW 审批 | 打开 `FLOW_COMMENTS` 并通过      | 审批成功，消息与流程状态同步         |
| CORE-06 | FLOW 驳回 | 驳回后由发起人打开 `FLOW_REFUSE` | 满足权限时显示重新发起               |
| CORE-07 | 外部直达  | 点击钉钉 `FLOW_COMMENTS`         | 免登后进入正确审批实例和 comment     |
| CORE-08 | 权限隔离  | 用非接收人访问消息 ID            | 后端拒绝或列表不可见                 |
| CORE-09 | 凭据保护  | 抓取 `/listMy`                   | 响应不包含外部终端密钥               |
| CORE-10 | 公司权限  | 修改 URL 中 `companyId`          | 子应用后端拒绝越权                   |

### 10.3 消息中心功能

1. 全部、审批流、通用业务分类计数正确。
2. 未读、已读、待办、已办与数据库状态一致。
3. 用平台原始标题验证关键词查询，分别检查当前列表和全部消息。
4. 日期起止边界包含当日 `00:00:00` 到 `23:59:59`。
5. 下拉刷新、加载更多和无数据空态正常。
6. 置顶后重新进入仍在前面，取消置顶恢复。
7. 选中分类后执行一键已读，验证仅该分类的未读通知被标记。
8. 批量已读只处理已选未读讯息。
9. 点开待办不误改已办。
10. 配置错误弹层可复制完整诊断信息。

### 10.4 FLOW 详情

1. `flowHandle` 同时带 `id/commentId` 时进入处理模式。
2. `flowViewer` 带 `id` 时进入只读模式。
3. 缺 `id` 提示审批参数缺失。
4. 处理模式缺 `commentId` 提示审批参数缺失。
5. 无历史版本时不显示历史驳回；详细信息仅在显式接入完整只读内嵌页时显示，不能重复摘要。
6. 历史版本可切换；当前节点 `backs` 在当前审批展示，发起记录与退回重提任务分开，多人意见不互相覆盖状态。
7. 通过、驳回和重新发起校验必填意见。
8. 沟通、加签和转审校验人员选择与单/多选规则。
9. 后端 `handle=false` 或 comment 已处理时不显示动作。
10. 人员接口失败时保留账号，页面仍可查看。
11. 作废权限、成功/失败/重复点击、作废后只读及消息平台回写按 §7.7 验收；普通通知不移动到已办。
12. 显式内嵌的页面成功/无权限/超时、旧页面兜底、账号公司切换及长内容完整展示按 §7.6 验收。

### 10.5 顶部提醒

1. 首次登录不弹历史消息。
2. 非消息中心页面分别新增普通业务通知、流程结果、抄送和待办，进入候选范围后均按设置提醒。
3. 同一消息关闭、页面切换或网络重试后不重复弹。
4. 有页面的未读通知在成功导航后标已读，错误配置或导航失败不标读；纯通知按阅读弹窗状态确认。
5. 点击待办提醒不标已办。
6. 消息中心页面、后台、访客和未登录状态不弹。
7. 连续消息按队列展示；队列积压合并为汇总，点击进入消息中心，不标记样本消息已读。
8. 关闭弹层、免打扰及按应用设置按 §3.7 生效；消息记录、计数和阅读、办理状态不随设置变化。
9. 未读与待办同进同出导致总数不变时，仍会检查候选中的新消息 ID。
10. 大量置顶或批量新增超出各前 5 条时，记录轮询边界，不能据此宣称平台已提供全量实时推送。
11. 轮询请求中切后台，返回响应不弹层；返回前台再巡检可识别消息。
12. 连续点击、通知设置变化、账号切换和页面卸载后，旧关闭动画不重复打开页面或误关闭新通知。
13. 点击未读提醒后等待已读确认，或等待公司加载时切换账号/公司，旧响应不改写新上下文的消息状态，也不打开旧消息。

### 10.6 钉钉真机

1. 清理钉钉缓存后首次点击，能重新免登，不使用旧 token 快跳。
2. 保留前一天的过期 token 冷启动，首次点击工作通知仍在免登后直达本次待办，不先落工作台，也不需要点击第二次。
3. 已登录且 token 有效时冷启动，仍消费本次 `redirect_url`，不先落工作台。
4. 弱网或免登失败时给明确提示，可重新进入。
5. 普通地址跨域或不在 `APP_PATHS` 时被拦截。
6. `FLOW_COMMENTS` 缺 `id/commentId` 时显示模板配置错误。
7. 仅对允许并启用个人通道的项目，验证钉钉工作通知接收人与内部账号映射；华新客户跳过此项。
8. token 失效时服务端刷新并重试一次。
9. 钉钉送达但消息中心查不到时，用目标账号和公司检查 `listMy?searchPc=false` 的移动投递结果。
10. 分别用纯通知、普通业务待办、审批待办验收。记录首次点击位置及业务容器关闭后的分类和页签，再与站内入口对照。

### 10.7 设备矩阵

| 终端          | 必测内容                               |
| ------------- | -------------------------------------- |
| 普通浏览器 H5 | 列表、搜索、日期、审批、子应用 webview |
| 钉钉 H5       | 免登、外部直达、缓存清理、返回行为     |
| 微信小程序    | 消息页、审批详情、底部弹层、人员选择   |
| App           | 消息页、审批详情、窄屏和返回栈         |
| PC            | 同一消息记录和状态与移动端一致         |

## 11. 使用说明：排障手册

### 11.1 钉钉收到，但消息中心没有

按顺序检查：

1. 模板和消息记录是否按平台约定投递到移动端。
2. `GET /oams/oaMessage/listMy` 使用 `searchPc=false` 时能否查到该条记录。
3. 列表查询的账号、公司是否对应目标接收人。
4. 当前分类、状态和日期筛选是否过滤了消息。
5. 消息是讯息还是待办，是否查询错状态。

### 11.2 消息中心有，但钉钉没收到

1. 模板是否选 `DingTalkPersonal` 或 `DingTalk`。
2. `detailList` 是否生成对应终端参数。
3. 对应钉钉终端的 RocketMQ 消费是否异常。
4. AppKey、AppSecret、AgentId 或 Webhook 是否有效。
5. 仅在项目允许并启用个人通道时，检查 `userNo` 是否等于钉钉 userid；不一致时检查服务端账号映射。
6. 钉钉接口返回的 `errcode/errmsg`。
7. 若已送达但点不开，查看实际钉钉 payload 的消息类型和点击地址，按[钉钉中转示例](#message-dingtalk-entry)核对。站内 `showUrl` 仍使用移动业务地址。

### 11.3 消息打开后仍是待办

这是正确行为。只有业务动作成功并调用：

```text
finish(relativeId, relativeType)
```

才会变为已办。继续检查发送与完成使用的 `relativeId/relativeType` 是否一致。

<a id="message-troubleshooting"></a>

### 11.4 跳转失败，按现象定位

先保存同一条消息的 `id/tempNo/type/resourceType/showUrl`，注明环境、入口和点击现象。审批业务页再保存响应中的 `flowInstance.mobileBusinessUrl`，钉钉入口另取实际卡片 URL。分享时使用脱敏值。

| 看到什么 | 查哪里 | 处理 |
| --- | --- | --- |
| 钉钉卡片不能点击，正文只有相对路径 | 平台下发的消息类型和卡片点击字段 | 配好可点击卡片，用 HTTPS 中转链接或钉钉微应用深链 |
| 钉钉点开只到工作台 | 两层 URL 各解析一次，检查当前环境实际发布的 `relay.html`、微应用 ID 和内层参数 | 进列表写 `target=message`。直达业务写同源的子应用完整地址。仅 SIT 验证成功时，单独检查 UAT 发布版本 |
| 站内环保待办报缺地址或前缀不匹配 | `listMy` 响应的 `showUrl`，以及门户应用注册 | 用 `/mbase/hb/ep/hazard/rectification`。只配 `mobileBusinessUrl` 或只填门户根地址都无法让普通待办打开子应用 |
| FLOW 消息进不了审批 | `tempNo`、流程实例 ID、待办 ID 和用户权限 | 办理需 `id/commentId`，列表点击的待办 ID 优先取 `relativeId`，其次取 `showUrl`。查看需实例 ID |
| 审批页有摘要但缺某个值 | 对比 `paramTemplate.code` 与 `params` | 发起流程时按模板补齐实际值 |
| 审批页没有「业务页面」 | 最终发起请求、流程存储、审批详情响应 | 用新实例确认 `flowInstance.mobileBusinessUrl` 已返回。有地址仍打不开时，按弹窗检查类型、来源和前缀 |
| 容器进入 PC 或 Microsoft 登录页 | 子应用深链 HTTP 响应、重定向链、HTML 脚本路径 | 优先确认网关有没有回退到 PC 门户或送到独立域名，再检查真实登录和嵌入策略 |
| 容器显示了设备应用，但提示「页面丢失」 | 子应用的真实路由和当前发布包 | 使用 `/mbase/sb/purchaseRequest?id=...` 或 `/mbase/sb/purchasePlan?id=...`，核对新审批响应是否还保留源码文件路径 |
| 业务页已进入，单据为空或接口 403 | 路由参数到组件的传递、首个业务请求、公司及访问权限 | 查页面是否收到业务主键，核对 token、公司和流程参与人只读权限 |
| 输入正确地址、单独打开也正常，但容器失败 | 基座注册前缀、实际部署环境、iframe 策略和认证跳转 | 先检查普通链接与钉钉放行是否一致，确认子应用允许嵌入。合法数据与地址仍不生效时，把脱敏材料交给基座维护方 |

基座配置错误弹窗展示原因、实际读取字段、脱敏路径和检查动作。「排查详情」区分字段缺失、类型、格式、来源、前缀及相关流程参数。复制信息会隐藏查询串、片段和 URL 用户信息。能通过来源和前缀校验，只代表基座接受这个目标，接下来仍要验收网关、路由、参数和权限。

### 11.5 顶部提醒不弹

1. 是否已完成该类消息的首次成功查询。未读通知和未处理待办分别建立历史基线。
2. 是否关闭本设备弹层、处于 22:00 - 08:00 免打扰，或关闭了对应应用提醒。
3. 用户是否已登录且非访客。
4. 应用是否在前台且已联网。回到前台或重新联网后，基座合并触发一次补查。
5. 当前是否正位于消息中心。
6. 消息 ID 是否已进入本机去重集合。
7. 核对 60/90/180 秒轮询周期及两类候选请求的响应。计数失败时也会查询候选，单类失败时另一类继续处理。

普通业务与 FLOW 共用提醒服务。还应检查消息是否进入未读通知或未处理待办的前 5 条候选；超出轻量轮询窗口或被置顶遮挡时，需到消息中心查阅，后续通过平台增量事件补齐。

### 11.6 PC 能打开，移动端不能

- PC `showUrl` 可能只是组件名，例如 `someBusinessDetail?id=1`。
- 移动端普通业务要求同源、以 `/` 开头且匹配已注册子应用。
- FLOW 的 `flowHandle/flowViewer` 可以由移动端专门解析，普通业务组件名不可以。
- 普通业务在 `showUrl` 填完整移动地址，并独立配置 PC 地址；审批业务页面在发起流程时填 `mobileBusinessUrl`，不要增加按标题猜页面的前端硬编码。

<a id="message-api-reference"></a>

## 12. 接口附录

### 12.1 消息中心

业务分类：

```http
GET /system/dictDtl/list
  ?current=1
  &size=-1
  &dictId=BJ0MOBIHM057ELODU677Q4MP1IJPPGJI
```

列表：

```http
GET /oams/oaMessage/listMy?hasRead=0&type=1&current=1&size=15&total=0&searchPc=false
GET /oams/oaMessage/listMy?hasRead=1&type=1&current=1&size=15&total=0&searchPc=false
GET /oams/oaMessage/listMy?handled=0&type=2&current=1&size=15&total=0&searchPc=false
GET /oams/oaMessage/listMy?handled=1&type=2&current=1&size=15&total=0&searchPc=false
```

可追加：

```text
resourceType
title
beginDate
endDate
```

计数：

```http
GET /oams/oaMessage/allRelativeMsgStatusNumber
GET /oams/oaMessage/allMsgStatusNumber
GET /oams/oaMessage/allMsgStatusNumber?resourceType={resourceType}
```

用户动作：

```http
POST /oams/oaMessage/readBatch
PUT  /oams/oaMessage/allRead?resourceType={resourceType}
PUT  /oams/oaMessage/star?id={messageId}
PUT  /oams/oaMessage/unStar?id={messageId}
```

服务端提供 `finishBatch`，但当前移动消息页不把“打开待办”作为完成动作。移动 API 中虽有 `/removeBatch` 封装，当前服务端未提供对应接口，且当前页面未使用。

泛微登录凭证（站内泛微流程入口）：

```http
POST /oams/fanweiOa/token
```

### 12.2 业务发送与生命周期

```http
POST   /oams/oaMessage/send
POST   /oams/oaMessage/finish?relativeId={id}&relativeType={type}
DELETE /oams/oaMessage/remove?relativeId={id}&relativeType={type}
POST   /oams/oaMessage/updateUserNo
```

### 12.3 审批

```http
GET  /flow/flowComment/getFlowCommentInfo?id={instanceId}&commentId={commentId}
GET  /flow/flowComment/getFlowInfo?instanceId={instanceId}
GET  /flow/personalFlow/getFlowHandleHistory?id={instanceId}&version={version}
GET  /flow/flowInstanceCommentTalk/getByCommentId?commentId={commentId}
POST /flow/flowInstanceCommentTalk/getByCommentIds
PUT  /flow/flowComment/approve
PUT  /flow/flowComment/refuse
POST /flow/flowInstanceCommentTalk/startTalk
POST /flow/flowInstanceCommentTalk/cancelTalk?commentId={commentId}
POST /flow/flowInstanceCommentTalk/commitTalk
POST /flow/flowInstance/addSignature
PUT  /flow/flowComment/relay
DELETE /flow/flowInstance/drop?flowId={instanceId}
GET  /hrms/user/list?strNameOrAccount={keyword}&size=20
```

### 12.4 消息字段契约

| 字段                      | 用途                                               | 当前服务端                |
| ------------------------- | -------------------------------------------------- | ------------------------- |
| `id`                      | OAMS 消息 ID、去重与追踪                           | 已支持                    |
| `tempNo`                  | 模板编码和 FLOW 策略                               | 已支持                    |
| `title/content`           | 列表和外部通知展示                                 | 已支持                    |
| `type`                    | `1` 讯息、`2` 待办                                 | 已支持                    |
| `hasRead/handled`         | 阅读和办理状态                                     | 已支持                    |
| `resourceType`            | 消息业务分类                                       | 已支持                    |
| `relativeId/relativeType` | 业务完成、删除、转办关联                           | 已支持                    |
| `showUrl`                 | 普通业务的移动地址；FLOW 消息的流程参数入口        | 已支持                    |
| `pcShowUrl`               | PC 专用地址；不参与移动选址，PC 查询映射需联调核对 | 环保后端 Builder 参考支持 |
| `terminals`               | 站内与外部推送端                                   | 已支持                    |
| `detailList`              | 终端参数                                           | 已支持，但列表必须脱敏    |
| `star/starTime`           | 置顶                                               | 已支持                    |

| `businessType/domainCode/appCode` | 领域和过渡判断 | mbase 已识别，OAMS 待扩展 |

本表是 OAMS 消息记录契约。流程发起入参 `mobileBusinessUrl`、审批响应 `flowInstance.mobileBusinessUrl` 与内部 FLOW 链接参数 `returnUrl` 属于另外的契约，见 §6.1–6.2，不能混入普通消息字段说明。

## 13. 发布检查表与维护边界

### 13.1 发布检查表

- [ ] 模板编码、类型和业务分类已评审。
- [ ] 正式模板按目标终端配置并验证双端查询；移动列表使用 `searchPc=false`。
- [ ] 外部终端参数已通过服务端验证且不会返回客户端。
- [ ] 需跳转的普通业务移动地址已配置到 `showUrl`；纯通知无地址可阅读、标读失败可重试；独立 PC 地址和双端查询映射已验收。
- [ ] 需要完整业务页面的审批已传入并持久化 `mobileBusinessUrl`，审批响应原样返回。
- [ ] FLOW 参数包含正确 `id/commentId`；钉钉直达及返回落在对应分类 / 状态；普通消息链接携带分类和类型。
- [ ] `relativeId/relativeType` 的发送、完成和删除口径一致。
- [ ] 子应用同时注册到 `portal-apps.ts` 与 `relay.html`。
- [ ] PC 与移动端使用同一测试消息完成回归；配置钉钉通道时一并验证钉钉入口。
- [ ] 未读 / 已读与待办 / 已办没有混用。
- [ ] 异常地址、越权、弱网和重复发送已验证。
- [ ] 客户端响应和日志中不包含外部终端密钥。
- [ ] 项目经理、技术经理和测试负责人完成验收签字。

### 13.2 维护边界

- 不为每个业务域再建一套移动消息列表。
- 不把钉钉会话状态当作业务消息状态。
- 不新增“根据标题或模板猜页面”的临时前端规则。
- 不因用户打开待办就调用完成接口。
- 不把跨域或未注册地址降级到工作台。
- 不在客户端响应和日志中暴露终端密钥。
- 不让 `relay.html` 与内部路由长期维持两套模板策略。
- 新增子应用必须同步两处白名单。
- 模板、字段、接口、终端参数和路由变化必须同步更新本文。
