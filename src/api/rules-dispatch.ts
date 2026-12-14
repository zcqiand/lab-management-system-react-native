// rules 域直连判定（REQ-2026-044 批③：M06/M04 数据面从本栈后端 5204 改直连
// rules 服务 5214；前缀清单转录 react 仓 e625725 终态，react 镜像批
// 2026-12-03 段③同款）。
//
// 背景：rules 域端点原走本栈后端同名 route 自读 PG，摘面后 404；基准形状 =
// 客户端直连 rules 服务（2026-12-15 起 rules 基址派生化：dev
// http://10.0.2.2:5214 / prod https://lab-rules.xiangru.uk——基址读取见
// src/config/app-config.ts rulesApiBaseUrl/rulesBaseUrlFor，未配置后端
// fail-fast 禁兜底）。本模块是前缀
// 判定的唯一 SSOT，orval fetch mutator 接线统一经 resolveRulesBase 分流。
//
// 前缀清单是**具体路径**，禁用 /api/inspection 整段——REQ-2026-044 批②（ADR-0061
// 2026-12-13 人裁）后 inspection 域全部七组已归 rules（字典四组 + links 四组），
// 但 B3 流程域仍留各栈，前缀保持具体路径锁边界，防止相邻路由前缀粘连误命中。
import {rulesApiBaseUrl} from '../config/app-config';

export const RULES_DOMAIN_PREFIXES: readonly string[] = [
  '/api/calculation-methods',
  '/api/technical-requirements',
  '/api/param-interfaces',
  '/api/report-name-interfaces',
  '/api/report-names',
  '/api/catalog/',
  '/api/calc/',
  '/api/inspection/standards',
  '/api/inspection/parameters',
  '/api/inspection/links/standard-parameter',
  // REQ-2026-044 批②：M06 全域收敛 rules（字典专项/项目两组 + links 三组）
  '/api/inspection/specialties',
  '/api/inspection/objects',
  '/api/inspection/links/object-parameter',
  '/api/inspection/links/object-standard',
  '/api/inspection/links/specialty-object',
];

/** path 命中 rules 域返回 true（调用方把 baseURL 换成 rulesApiBaseUrl()）。 */
export function isRulesDomain(path: string): boolean {
  return RULES_DOMAIN_PREFIXES.some(p => path.startsWith(p));
}

/**
 * mutator 层分流：命中 rules 域返回 rules base，其余返回 null（保持现行
 * apiBaseUrl 链路不变——调用方只在非 null 时覆写 baseURL）。
 */
export function resolveRulesBase(path: string): string | null {
  return isRulesDomain(path) ? rulesApiBaseUrl() : null;
}
