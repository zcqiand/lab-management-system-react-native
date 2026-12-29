// dictVerdict 纯函数契约钉面（refdata-i18n Task 12，镜像 react 正典 1205ce0）。
// RN 接线面=枚举形态：receipt-detail resultLabel 的 pass/fail 闭集（web 仓的
// zh 闭集形态同函数兼容，两套输入都钉）；未知值原样返回不抛错。
// 工程设施测试，不挂业务 fn ID。
import {describe, expect, it} from '@jest/globals';
import {dictVerdict} from '../../src/i18n/dict-verdict';

describe('dictVerdict 枚举映射', () => {
  it('枚举形态 pass/fail 各语言', () => {
    expect(dictVerdict('pass', 'zh-CN')).toBe('合格');
    expect(dictVerdict('pass', 'en')).toBe('Pass');
    expect(dictVerdict('fail', 'en')).toBe('Fail');
    expect(dictVerdict('pass', 'zh-TW')).toBe('合格');
    expect(dictVerdict('pass', 'ja')).toBe('合格');
    expect(dictVerdict('pass', 'de')).toBe('Bestanden');
    expect(dictVerdict('pass', 'es')).toBe('Conforme');
    expect(dictVerdict('fail', 'de')).toBe('Nicht bestanden');
    expect(dictVerdict('fail', 'es')).toBe('No conforme');
  });

  it('zh 闭集形态（web 同构）：合格/符合→pass、不合格/不符合→fail', () => {
    expect(dictVerdict('合格', 'en')).toBe('Pass');
    expect(dictVerdict('符合', 'en')).toBe('Pass');
    expect(dictVerdict('不合格', 'en')).toBe('Fail');
    expect(dictVerdict('不符合', 'en')).toBe('Fail');
    expect(dictVerdict('合格', 'zh-CN')).toBe('合格');
  });

  it('未知值回退原文不抛错（—/空串/自由文本/未知 locale）', () => {
    expect(dictVerdict('—', 'en')).toBe('—');
    expect(dictVerdict('', 'en')).toBe('');
    expect(dictVerdict('自由文本备注', 'en')).toBe('自由文本备注');
    expect(dictVerdict('pass', 'xx-YY')).toBe('pass');
  });
});
