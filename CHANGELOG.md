# 更新日志

格式照 `v<MAJOR>.<MINOR>.<PATCH>-<YYYYMMDD>`。尚无 tag。

## [Unreleased]

- **shared 5.147 分页 @doc 校准镜像（2027-01-01，shared 0888649）**：gen-shared regen
  生成物（op/model 描述注释面漂移，纯描述零线格式）；shared 侧通用 `Page<T>` 中性化 +
  切片域 8 op 语义落定见 shared CHANGELOG 正典条。


- feat(i18n): **②UI 字典 dictVerdict——verdict 闭集枚举映射与接样详情接线（2026-12-30，refdata-i18n Task 12，镜像 react 正典 1205ce0）**——`src/i18n/dict-verdict.ts`（`dictVerdict(value, locale)` 闭集映射，**RN 双形态输入**：API 枚举 pass/fail（RN 消费形态）+ zh 字面 合格/符合/不合格/不符合（web 仓同构形态），未知值原样回退不抛错）+ messages 六表增 `verdict.pass`/`verdict.fail` 两键。接线唯一判定展示面：`receipt-detail-screen` `resultLabel(result, locale)` 经 dictVerdict 六语化（原 pass→合格/fail→不合格 zh 硬编码退役；useI18n 取 locale；缺席仍 —）。TDD：`tests/i18n/dict-verdict.test.ts` 3 例 9 断言（cp 形写测试不触发 guard 自动入红 → 手动 `phase.py --to red` → gate L4 红证 Cannot find module → 出红区 → 实现 3/3 绿 + i18n/pick-i18n 回归 19/19）。门 L0-L5 exit 0（修复 1 轮=Prettier）。**注**：本条随六语登录批在途件收口同 commit 落账（本批 commit 不含 CHANGELOG，5187aef 先例）。兄弟仓同步清单：react/vue/angular/nextjs 本批收官（Task 12 五前端满格）。

- feat(i18n): **参考数据五语消费内核 pickI18n（2026-12-29，refdata-i18n Task 9 P1b，正典=nextjs/react/vue/angular 同签名）**——`src/i18n/pick-i18n.ts`（`pickI18n(value, i18n, locale) -> i18n?.[locale] ?? value ?? ''`；三铁律=不跨语言回退/zh-CN 永走基列/可空全兼容）+ `tests/i18n/pick-i18n.test.ts` 8 例契约钉面（红证 Cannot find module → 实现 → 8/8 绿）。Step 3/3b N/A：13 域无参考数据展示屏（wiring-inventory 在案），全消费点随 Phase 2+ 屏面接入。全门 L0-L5 exit 0（147 条目引用完整）。**注**：本条与六语登录批条目同工作区在途，随该批收口同 commit 落账（5187aef 先例：在途件不混批 commit）。

- feat(i18n): **六语登录镜像波（2026-12-26，TDD red-first，全门 L0-L5 exit 0）**——同批用户需求「saas+lab 案例仓增加英/日/简/繁/德/西六语，登录时选语言并确保界面不变形」（方案 A：Phase 1 只译 UI chrome，数据库/测试数据/后端契约零改动，CT 无需同步；Phase 2 参考数据 code→label 映射挂账）。实现：零依赖 TS i18n 内核 `src/i18n/{messages,locale-store,provider,language-switcher}`（zh-CN 默认 + zh-TW/en/ja/de/es；`translate` 占位符替换 + 未知 key 回退；`lab.locale` 落既有 KeyValueStorage/AsyncStorage 复用、不新增 lock 外库；I18nProvider 启动 hydrate + 切换写入，非法存储值自愈、select 非法 fail-fast）+ 登录屏底部 `LanguageSwitcher`（Modal 六语原生名，testID `language-switcher`/`locale-row-<code>`，文本 `numberOfLines=1` 防长文案撑破）；登录屏占位符/按钮/当前后端/切换后端/重新配置/后端 Modal 全量 t() 化；配置屏标题/保存/选项 t() 化；App 加载文案 t() 化；未包 Provider 的组件直渲缺省 zh-CN 保持既有断言不变。测试：`tests/i18n/i18n.test.ts` 8 例 + `tests/i18n/login-i18n.test.tsx` 6 例（共 14 例，含六语逐一切换、持久化回读、后端 Modal 六语化、配置页 en）；全量 gate L0-L5 exit 0（141 功能条目引用完整，软告警 60 既有基线）。兄弟仓同步清单：Web 八仓（nextjs/react/vue/angular × saas+lab）+ Flutter 两仓先行收官；saas-react-native 同批收官；跨仓共享 i18n SSOT 升格 shared 需人批；Phase 2 参考数据翻译挂账。

- feat: **批量操作转录（2026-12-15，REQ-2026-045 挂账批 A——android 队列批量动作批对齐）**——
  共享 `src/features/shared/batch-act-section.tsx`（android ReceiptsActSection +
  ReceiptsActBar + BatchActReasonDialog 逐字转录）：逐动作按钮（BatchAction(action,label,
  needsReason) 同构），needsReason 先弹确认弹窗（确认${label}/动作：/单数：N/退回理由/
  执行中…）再一次全量选区 perform；逐单业务失败拼接红字不 throw 不吞
  （`${id}：${message ?? '操作失败'}` join '；' 全角正典）；API 成功即回填+清选区
  （部分失败不例外）；异常只上红字不回填；空选/未决 handler 守卫兜底（RNTL 不查 disabled）。
  接样列表屏补选区（receipt-check-{id} ☑/☐）+ 操作条挂 actReceiving 缝（已选 N 单 + 提交）；
  分配队列屏既有选区接操作条挂 actAssigning 缝，双按钮组 提交/退回带理由（android
  AssignQueueActSection「换 act 缝即用」同款）。jest 228/228（24 suites，+5 批量段：
  批量提交收尾/部分失败红字/空选守卫/队列批量提交/批量退回带理由），门 L0-L5 全绿。
  行文本形状不变（WT-… · 混凝土，Maestro feature-smoke + App 接线锚依赖）。

- fix: **终审 deferred minors 清偿（2026-12-15，⑦⑧ 两项）**——
  ⑧ **切换租户失败静默**（真缺陷，TDD 红先）：App.handleSwitchTenant 的 rejection 原为
  unhandled promise（Home onPress 语句式派发不回灌）——HomeScreen 收口内联上屏
  （onSwitchTenant 改 Promise<void> 契约 + switchError 态 + 租户条下错误行，成功即清）。
  ⑦ **死代码三件**（绿灯下重构）：App.tsx 退役 styles 五枚（sessionBox/title/hint/button/
  buttonText，grep 零引用）；tests/api/rules-dispatch.test.ts 空 afterEach 摘除；
  receipts-screens 重复 stub（makeReceipt/makeHistory/makeService 63 行）收敛共享件
  tests/helpers/test-service-stub（本文件「未消费动作拒绝」防御保留为薄包装）。jest 223/223
  （24 suites，+1 切换租户失败上屏），门 L0-L5 全绿。

- fix: **终审修复波（2026-12-15，全分支 opus review 0 Critical / 2 Important + 6 Minor，
  2 Important 按效应升格入修复波）**——
  ① **详情/表单/报告详情无返回路径**（Important-1）：ReceiptDetailScreen/ReceiptFormScreen
  补 `onBack` 顶栏 返回（queue-screen 同款 topBar+testID back-button），App 三分支接线
  （详情→列表 / 表单→detailId 有则回详情否则列表 / 报告详情→队列）；② **详情屏只渲染 5/21
  正典字段**（Important-2，AC-3）：接样信息卡按 android ReceiptDetailFields 21 行逐行同序
  重写（ReceiptScreens.kt:1078-1098 转录正典），补本地 resultLabel（pass→合格/fail→不合格/
  缺席 —，android 逐字同源）；③ 登录屏 busy 守卫（Important-3）：登录未决期间 切换后端/
  重新配置 不触发（旧 token 跨后端竞态），Modal 行 busy 兜底同款；④ App hydrate 异常降级
  （Important-4）：存储层故障不永久卡 hydrating，selectedKey 读不到进配置屏重走；⑤ 详情屏
  流程动作防重（Important-5）：`acting` 态 handler 首行守卫（handleDelete 同款），提交/退回/
  审核通过/批准/退回/撤回 六按钮全兜。门 L0-L5 全绿，jest 222/222（24 suites，+9 终审修复波）。
  **测试配方指纹**：onPress 返回 promise 时 un-awaited 派发后 state 更新要靠 waitFor（锚
  busy 文案或调用计数）flush 再渲染——直接连按读的是旧渲染闭包，守卫恒 false；App 装配测试
  hydrate 异步先 waitFor 用户名 placeholder 再 changeText。

- fix: **登录屏/安排弹层没铺满手机屏（2026-12-15，用户真机实测修复波）**——
  转录走样第二波（App 根同族挤压指纹藏在屏内）：① LoginScreen 屏根
  `alignItems:'center'` + 输入框钉宽 240dp → 去 center、去钉宽，改
  `paddingHorizontal: 24`（android 正典 MainActivity LoginScreen=
  fillMaxSize+24dp+fillMaxWidth，登录按钮同款 fillMaxWidth，通栏形状逐字对齐）；
  ② AssignSheet 箱体钉宽 300dp → 通栏拉伸（overlay alignItems stretch + 24dp，
  android AssignmentScreens 全 fillMaxWidth 同构）。TDD 三红（input width 240 /
  root center / box width 300）→绿，+3 布局正典测试，jest 213/213，门 L0-L5 全绿。
  副付：GA 翻转触发 L5 新硬门「已上线但无 UI 入口」——报告队列三态 chips 补
  `// @entry` 锚（report-queue-screen.tsx，一锚一 ID，双 ID 须两枚注释）。
  截图前后对比 `_work/t8-screen-{current,after-fix}.png`。

- feat: **T8 收链——Maestro 双流真航 + 两个真 UX 缺陷修复 + GA 翻转（2026-12-15，REQ-2026-045 收官）**——
  ① `maestro/login-smoke.yaml` 更新（15 步：配置屏选后端→登录链→工作台→登出回环）+
  `maestro/feature-smoke.yaml` 新建（31 步：登录后四功能入口逐屏进入/返回→登出回环），
  双流真机 exit 0，回执 `_work/2026-12-15-t8-maestro-*.log`；② **修复一：状态条窗口
  遮盖**——edge-to-edge（Android 15 targetSdk 35）下 RN 内建 SafeAreaView 不生效，
  顶栏渲染进状态条窗口条带 → 节点 visibleToUser=false，Maestro 整节点弃掉（uiautomator
  dump 却可见）。App 根 SafeAreaView 加 `paddingTop: StatusBar.currentHeight`；生死线
  =节点露出于状态条下沿（露几像素幸存，全盖即弃）；③ **修复二：根 alignItems:'center'
  挤压**——App 根 center 把 flex:1 屏根压成内容宽窄柱（640px/1080），home 2×2 入口卡
  挤到单字一行，第二行单元 a11y bounds 反转（top>bottom 负高度）→ Maestro 弃节点
  （工作台只见两格）。去 alignItems:'center'，屏根通栏拉伸；④ 三队列屏返回钮补
  testID `back-button`（Maestro 按 id tap，锚文本漂移免疫）；⑤ SOP §⑤ 指纹表新增两行
  （状态条遮盖 / alignItems 挤压，均注「App.tsx 已修」）；⑥ REQ-2026-045 落
  docs/requirements/（状态 已验收，验收记录含门 L0-L5 全绿 + jest 210/210 + 双流
  exit 0）；⑦ 树 GA 翻转 M03.F05.I04 / M03.F06.I04 开发中→已上线（免批类③，tree_change
  --apply，一次性令牌两枚分两次写入——首枚耗于 F05.I04 后 F06.I04 被 hook 拦，重提案
  补翻转，焚账自查过）。门 L0-L5 全绿，jest 210/210。

- feat: **运行时后端配置层 + env 烘焙退役（2026-12-15，RN 四功能对齐 android 批 T1）**——
  七栈注册表 `src/config/backend-registry.ts`（正典镜像 react backend-config.ts，
  label 与 android BackendSelectorTest 逐字同源；dev 表 10.0.2.2:5201/04/05/06/07/
  10/11，prod 表 lab-<key>.xiangru.uk 前瞻面）+ `BackendStore`（AsyncStorage 持久化
  键 backend.selected，陈旧/非法 key 视为未配置并自愈清除——android 静默归一
  DEFAULT_KEY 不镜像，ADR-0019 优先于规格权威镜像）+ app-config 重接线
  （setBackendKeyReader 注入口；apiBaseUrl/rulesApiBaseUrl 未配置 throw「后端未配置」，
  rules 基址派生化 rulesBaseUrlFor(dev 10.0.2.2:5214 / prod lab-rules.xiangru.uk)）；
  **env 双键 RN_API_BASE_URL/RN_LAB_RULES_API_URL 退役**：babel 内联插件卸载、
  babel.config.js 回归模板形状、tests/babel-config.test.js 删除、.env.example 重写
  （零 env 键占位）；13 测试文件守卫块换 tests/helpers/test-backend.ts
  wireTestBackend()（aspnetcore 测试 key），URL 断言 127.0.0.1→10.0.2.2。
  jest 159/159（+13 新增），门 L0-L5 全绿。AsyncStorage autolinking 需重编 APK。

- fix: **终审修复波（2026-12-15，全分支 review 6e29168..5f089de 2 Important）**——
  ① babel 门控改真 **caller 键控**（`api.caller(c => c.name === 'metro')`）：原按
  `NODE_ENV === 'test'` 判定两个方向都不对称——jest 被外部设成 production 会误烘焙
  （app-config fail-fast 测试变死代码）、NODE_ENV=test 污染 shell 起 metro 会静默
  漏烘焙（2026-12-12 家族实付形态）。探针=`@babel/core transformSync` 直调 +
  **`jest.resetModules()` 每次强制新鲜加载**（babel 对 config 文件求值有进程内缓存，
  不重置则 object 形态配置只读一次 NODE_ENV，红灯方向 2 会被缓存假过）；
  **`api.cache(false)` 与 `api.caller()` 互斥**（"Caching has already been
  configured"），caller 本身即缓存键。② 登出 busy 防重：`loggingOut` 态 + disabled +
  「登出中…」+ handler 首行守卫。**测试指纹：pending promise 未决期间
  `await fireEvent.press` 永不落定（v14 act 等 handler 链）——先派发不 await，
  waitFor 断言 busy 态，resolve 后再 await press promise**。附 SOP 修正（rules 探活
  路径 `/api/health`→`/healthz`）。门 L0-L5 全绿，jest 146/146。

- feat: **native 工程面 + env 烘焙 + Maestro 首航（2026-12-14~15，SDD 六任务批收官）**——
  android/ native 工程面补挂（throwaway init 0.88.1 拷入，applicationId
  `io.xr.labmanagement.rn` 与 Kotlin 包名 com.rnsurfacegen 分离，am start 需全类路径
  `io.xr.labmanagement.rn/com.rnsurfacegen.MainActivity`）→ 首航 assembleDebug exit 0
  （122MB APK）；env 编译期烘焙（babel caller 限定 metro，include 白名单双键
  RN_API_BASE_URL/RN_LAB_RULES_API_URL，jest 面 fail-fast 语义不变）；登录屏首个真 UI
  （TDD 红先，RNTL v14 react19 线，装配面不挂 fn-ID——1.A⑯ 先例）；Maestro
  login-smoke 正件 + docs/manual-test.md SOP + 首航全绿（模拟器/Metro/两跳后端真链：
  5204 代理→5101 IdP，alice 真登录+登出回环）。**四指纹**：① babel caller 限定
  （NODE_ENV=test 短路 + include 白名单，禁全量 env 内联）；② bundle grep 终验
  **metro transform cache key 不含 babel 运行时读的 env——bundle:android 固化
  --reset-cache**（无 env 门跑缓存 undefined 版 app-config 污染烘焙）；③ RTL react19
  线 **render/fireEvent 全 async 必 await**（overlap act 丢更新）；④ Maestro RN 首航
  配方（冷启动 60s wait / Gboard hideKeyboard 双字段 / aspnetcore health 裸路径
  `/health`）。JDK 17 钉版（RN gradle-plugin jvmToolchain(17)，与 android 21/flutter
  bytecode-17 区分）；D 盘 gradle-home + init.d aliyun 镜像前置（JVM 不认 HTTP_PROXY）。
  门 L0-L5 全绿各任务收账。**兄弟仓同步清单**：saas-identity-platform-react-native
  同形状回放（applicationId `io.xr.saasidentity.rn`、flow 锚文本同构、凭据同
  alice/dev123456、后端链换 saas 槽 5104/5101；JDK 17 + 腾讯云 wrapper + init.d env
  三件套照抄）——挂账待批。

- chore(orval): **labRules entry 退役——M06/M04 SSOT 回归 shared 全量 spec（REQ-2026-044 批④ ADR-0062，2026-12-14）**——shared `6b5b6a4` 全量 spec 复活 M06/M04 面，主 api entry 直吃全量 spec 重新覆盖 8 个 M06/M04 tag 目录（endpoints 零 diff 实证）；`orval.config.ts` 摘 labRules entry（其源 rules 仓 generated/openapi/openapi.yaml 随批④ SSOT 回归已物理删除）。**M06→rules 调用地址分流不变**：transport 层 rules-dispatch（mutator 按路径前缀分流，`src/api/rules-dispatch.ts` SSOT，批③ 已落）对生成面无感知。`.state/last-gen-shared.json` marker 推进 `6b5b6a4`。gate L0-L5 全绿。**兄弟仓同步清单**：lab-react（2e0d031）/ lab-vue（20881f4）/ lab-angular（4f606b1）/ lab-nextjs 同形状同批；swift/android/harmonyos 消费全量 spec 零 diff 不进本波。

- docs: **REQ-2026-044 批③ RN 直连落地收官（2026-12-14）**——react-native 消费面直连
  rules 三 commit 链：8feb2a3（rules 域前缀判定 SSOT + rulesApiBaseUrl fail-fast）→
  64946e7（mutator 分流一行接线，鉴权零改动直传）→ 480538d（orval 双源 labRules entry，
  regen 端点零 diff byte-identical）。批② 树镜像 55 行已废弃语义不变（数据层切换，
  非语义变更），挂账批③ 清账。门 L0-L5 exit 0（2026-12-14 在册）+ jest 14 suites /
  120 tests 全绿 + trace.json 零 diff。
- docs(tree): **树镜像 descope——M06 F01-F10 + M04 F06-F09 55 镜像行翻已废弃（REQ-2026-044 批② sibling 同步批，ADR-0061 人裁凭证，2026-12-14）**——确定性变换脚本产 candidate+patch 文摘（suite _work/descope-transform.py），模型只做转录式小步 Edit（每段提案→--approve→单次 Edit，禁整文件单发 Write），byte-equal 终验；本仓措辞：消费面直连 rules 迁移挂账批③（本仓批② 未落地）。
- 同步契约镜像——四码表 tenantId 摘键 + models 中文 @doc 补齐（shared 8546aa6..4d42191 随批）
- 消费面陈旧字段清（regen 后 L3 收绿）：tests/fixtures 与 admin-service/dictionary-service
  必填守卫对齐生成契约退役面——四码表 tenantId、TechnicalRequirement tenantId、
  CalculationMethod specimenCount、InspectionParameter rawName/canonicalName/aliases、
  ParamInterface componentPath/sortOrder（改 config schema+version）、
  InspectionReportName extFields（改 templatePath）。**注：此红为上一生成面补齐批
  （3dc53b0）遗留，非本批引入**；shared/function-tree.md 镜像行 M06.F03.I02/I03、
  F05.I03、F07.I02/I03、F08.I03 仍描述退役字段（镜像随 shared 树另批）。
- **ADR-0059 镜像批（2026-12-11，树废弃 `680c909` 随批收口代码面）**：
  - **F07/F08 摘除**：report-flow-service actIssuance/actArchived 退役（接口+实现+生成
    client import 收窄至 review/approve）；report-flow.test.ts 随摘除收窄（F07.I05/F08.I05
    act 两例、F07.I02/F08.I02 detail 两例、F07.I04/F08.I04 三态过滤器两例删除）。
  - **F03 全族摘除**：样品/检测记录消费面退役（src/features/samples/ 与
    src/features/test-records/ 四文件 + tests/samples.test.ts / test-records.test.ts）——
    ADR-0059「数据录入功能级退役」镜像；两模块经 grep 复核零消费方（仅自测试引用，
    App 尚为 Phase 0 骨架），读侧接口端点在生成 client 层保留（F05/F06/F09 消费语义，
    照 ADR-0059 废弃理由）。
  - **界面调整 N/A**：App.tsx 仍为 Phase 0 零业务骨架，android 界面五项（工作台/弹窗
    切租户/状态中文/勾选按环节/FAB 退役）无用户面可镜像；真机 UI 面落地时按 react
    正典 + android 同款补齐（挂账）。
  - 门禁 L0-L5 全绿（jest 全过 + metro bundle）；swift 同面摘除挂账等 Mac。
