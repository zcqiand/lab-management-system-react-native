// dictVerdict —— ②UI 字典：verdict 闭集枚举映射（refdata-i18n Task 12，
// 镜像 react 正典 1205ce0；RN 接线面=receipt-detail resultLabel 的枚举形态）。
// 闭集输入双形态：API 枚举 pass/fail（RN 消费形态）+ zh 字面 合格/符合/
// 不合格/不符合（web 仓同构形态）；未知值（—/空串/自由文本/未知 locale）
// 原样返回不抛错（spec ② 已知边界）。
import {MESSAGES} from './messages';

const VERDICT_KEY_BY_VALUE: Record<string, 'verdict.pass' | 'verdict.fail'> = {
  pass: 'verdict.pass',
  fail: 'verdict.fail',
  合格: 'verdict.pass',
  符合: 'verdict.pass',
  不合格: 'verdict.fail',
  不符合: 'verdict.fail',
};

export function dictVerdict(value: string, locale: string): string {
  const key = VERDICT_KEY_BY_VALUE[value];
  if (!key) return value;
  const entry = MESSAGES[locale as keyof typeof MESSAGES] as
    | Record<string, string>
    | undefined;
  return entry?.[key] ?? value;
}
