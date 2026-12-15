# REQ-2026-045 RN 四功能屏对齐 android + 运行时可选后端

| 项 | 值 |
|---|---|
| 提出人 | 用户（人裁 2026-12-15：方案 A，「反正需求与 android 对齐」） |
| 提出日期 | 2026-12-15 |
| 优先级 | P1 |
| 状态 | 已验收 |
| 关联 ADR | —（设计文档 `docs/superpowers/specs/2026-12-15-rn-android-parity-features-design.md` 为规格权威） |

## 1. 需求描述

用户原话：「反正需求与 android 对齐」。

理解：React Native 仓此前只有 API 消费层（REQ-2026-037 L-T4/L-T5 服务与测试面），没有可点的工作台功能屏。本批把 android 仓已有的四张功能屏转录到 RN——接样列表、任务分配（队列 + 安排弹层）、报告审核、报告批准（队列 + 三态过滤 chips）——并对齐登录形态：首次打开进配置屏运行时选后端（AsyncStorage 持久化），登录屏可切换后端/重新配置，env 烘焙（`RN_API_BASE_URL` 等）退役。

### 澄清记录

| 疑问 | 澄清结论 | 澄清人 | 日期 |
|---|---|---|---|
| 规格权威是谁 | android 仓源码为转录正典（ReceiptListScreens.kt / AssignmentScreens.kt / ReportPhase.kt 对照转录），suite 设计文档为流程权威 | 用户 | 2026-12-15 |
| 方案取舍 | 方案 A 人裁通过（见设计文档 Approaches 节） | 用户 | 2026-12-15 |
| 数据录入/发放/归档 | 手机端已废弃（ADR-0059 descope），本批只做接样 + 报告两消费面，报告流只留审核/批准两环节 | 用户（2026-12-13 人裁在案） | 2026-12-15 |

## 2. 验收标准

> ID 措辞：每个功能 ID 旁边带功能名——裸 ID 引用是已知陷阱（ID 改号时句子失去可读性）。

| 编号 | 场景（给定） | 操作（当） | 预期（则） |
|---|---|---|---|
| AC-1 | 已登录工作台 | 依次点 接样列表 / 任务分配 / 报告审核 / 报告批准 四入口 | 各自进入对应队列屏（M03.F01.I01 接样单列表、M03.F02 任务分配、M03.F05 报告审核、M03.F06 报告批准消费面），顶栏 返回 回工作台；Maestro feature-smoke 全绿 |
| AC-2 | 接样列表屏 | 加载 | pin 接样中环节，行=委托编号·检测类别+环节标签，顶栏 新建接样 入口（M03.F01.I01 消费） |
| AC-3 | 接样单详情 | 点列表行 | 聚合渲染全字段 + 流程历史（M03.F01.I02 接样单详情、M03.F01.I06 流程历史）；receiving 阶段可 提交/退回/编辑/删除（M03.F01.I08 接样-提交）；表单必填 fail-fast（M03.F01.I03 创建 / M03.F01.I04 更新） |
| AC-4 | 任务分配队列 | 保存安排 / 取消安排 / 提交 | 分别调 PUT /api/receipts/{id}/task 三字段（M03.F02.I01 任务分配）、清空调用形状（同端点）、POST assigning/act（M03.F02.I05 任务分配-提交） |
| AC-5 | 报告审核队列 | 切 全部/未审核/已审核 chips | 重查携带 filter 实参（M03.F05.I04 报告审核三态过滤器）；详情动作面 审核通过/退回/撤回 调 review/act（M03.F05.I07 报告审核-提交） |
| AC-6 | 报告批准队列 | 切 chips / 批准 | 同 AC-5 形状，approval→issuance（M03.F06.I04 报告批准三态过滤器、M03.F06.I05 报告批准-提交） |
| AC-7 | 首启（无存储记录） | 打开 app | 进配置屏选栈行→保存→登录屏；选择落 AsyncStorage，后续启动直达登录屏；登录屏可 切换后端（清会话）/重新配置；未配置时 API 调用 fail-fast throw（ADR-0019，禁默认值兜底） |
| AC-8 | 收链验收 | 跑门与冒烟 | suite gate L0-L5 全绿 + `maestro test maestro/login-smoke.yaml` 与 `feature-smoke.yaml` 双流 exit 0，回执落 `_work/` |

## 3. 任务拆解

| 任务 ID | 任务描述 | 类型 | 负责人 | 预估 | 状态 |
|---|---|---|---|---|---|
| T-1 | 运行时后端配置层（registry/store/adapter + app-config 重接线 + env 烘焙退役） | 开发 | Claude Code | — | 已完成（3e0129e） |
| T-2 | App 四态路由 + 配置屏 | 开发 | Claude Code | — | 已完成（38a1e40） |
| T-3 | 登录屏后端切换器 + 重新配置 | 开发 | Claude Code | — | 已完成（2ebebcd） |
| T-4 | Home 工作台（顶栏/资料卡/租户条/2×2 入口） | 开发 | Claude Code | — | 已完成（9ecb8be） |
| T-5 | 流程中文标签 + 接样三屏 | 开发 | Claude Code | — | 已完成（5b4b215） |
| T-6 | 任务分配队列 + 安排弹层 | 开发 | Claude Code | — | 已完成（08788ca） |
| T-7 | 报告审核 + 报告批准队列 | 开发 | Claude Code | — | 已完成（3b2caca） |
| T-8 | 收链（Maestro 双流 + SOP + REQ/树 + CHANGELOG） | 收链 | Claude Code | — | 已完成 |

## 4. 功能影响（需求与功能对齐的唯一位置）

| 功能 ID | 功能名称 | 影响类型 | 说明 | 关联任务 |
|---|---|---|---|---|
| M03.F01.I01 | 接样单列表（React Native 消费面） | 变更 | API 消费面已有（REQ-2026-037），本批落地 UI 屏（列表屏 + 返回头行） | T-5 |
| M03.F01.I02 | 接样单详情（React Native 消费面） | 变更 | 落地详情屏（聚合渲染） | T-5 |
| M03.F01.I03 | 创建接样单（React Native 消费面） | 变更 | 落地表单屏新建面 | T-5 |
| M03.F01.I04 | 更新接样单（React Native 消费面） | 变更 | 落地表单屏编辑面（PATCH 差量） | T-5 |
| M03.F01.I05 | 删除接样单（React Native 消费面） | 变更 | 详情屏删除动作接线 | T-5 |
| M03.F01.I06 | 接样单流程历史（React Native 消费面） | 变更 | 详情屏流程历史渲染 | T-5 |
| M03.F01.I08 | 接样-提交（React Native 消费面） | 变更 | 详情屏 提交/退回 动作 | T-5 |
| M03.F02.I01 | 任务分配（React Native 消费面） | 变更 | 落地队列屏 + 安排弹层 | T-6 |
| M03.F02.I05 | 任务分配-提交（React Native 消费面） | 变更 | 弹层 提交 动作接线 | T-6 |
| M03.F05.I04 | 报告审核三态过滤器（React Native 消费面） | 变更 | 落地 chips（全部=不传 filter / not_yet / submitted）→ GA 翻转 | T-7 |
| M03.F05.I07 | 报告审核-提交（React Native 消费面） | 变更 | 详情动作面 actReview 接线 | T-7 |
| M03.F06.I04 | 报告批准三态过滤器（React Native 消费面） | 变更 | 落地 chips → GA 翻转 | T-7 |
| M03.F06.I05 | 报告批准-提交（React Native 消费面） | 变更 | 详情动作面 actApprove 接线 | T-7 |

> 树面动作：仅 M03.F05.I04 / M03.F06.I04 两行为 `开发中→已上线` GA 翻转（免批类③，凭本 REQ 验收记录）。其余行中详情/表单/动作类（如 M03.F01.I02/I03/I04/I05/I06/I08、M03.F05.I07、M03.F06.I05）本就是 `已上线`（API 消费面先行落地），本批只充实 UI 实体，不动树；**详情查看类 M03.F05.I02 / M03.F06.I02 仍为 `开发中`**——本批交付了报告详情复用面但未挂独立 fnTest 锚（L5 软告警在案），不随本批翻转。

## 5. 流程影响

无（纯消费面转录，flow-function-map 步骤不变）。

## 6. 风险与回滚

| 风险 | 影响面 | 缓解 | 回滚方式 |
|---|---|---|---|
| 状态条遮盖顶栏（edge-to-edge 内缩缺失） | 全部队列屏顶栏 | App 根 paddingTop: StatusBar.currentHeight 修复（T8 实测指纹） | revert App.tsx |
| 切换后端残留旧 token | 登录链 | 切换/保存均 session.clear（android 同款） | — |
| Maestro 锚漂移（文案改） | 冒烟门 | 锚选取注记写在 yaml 头注释；红时先查锚再疑功能 | — |

## 验收记录

- 人工验收通过（2026-12-15）：suite `gate.py -p lab-management-system-react-native` L0-L5 全绿（exit 0）；jest 210/210；`maestro test maestro/login-smoke.yaml` 与 `maestro test maestro/feature-smoke.yaml` 双流 exit 0，回执 `_work/2026-12-15-t8-maestro-login-smoke.log` / `_work/2026-12-15-t8-maestro-feature-smoke.log`（真机航迹：配置屏→登录链→工作台→四屏进入/返回→登出回环）。
- 修复波复验通过（2026-12-15，用户真机实测「界面没有铺全手机界面」→ da910cd）：登录屏/安排弹层去屏内 center/钉宽（android fillMaxWidth 正典对齐），门 L0-L5 全绿，jest 213/213，双 Maestro 流复跑 exit 0，回执 `_work/2026-12-15-t8b-maestro-login-smoke.log` / `_work/2026-12-15-t8b-maestro-feature-smoke.log`。
