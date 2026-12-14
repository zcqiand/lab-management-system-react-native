# 更新日志

格式照 `v<MAJOR>.<MINOR>.<PATCH>-<YYYYMMDD>`。尚无 tag。

## [Unreleased]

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
