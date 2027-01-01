/**
 * i18n 内核 + locale 持久化（2026-12-26 六语登录镜像波）。
 * 默认 zh-CN；键集合六语对齐；占位符集合六语一致；LocaleStore 非法值自愈。
 */
import {describe, expect, it} from '@jest/globals';
import {
  DEFAULT_LOCALE,
  LANGUAGE_NAMES,
  LOCALES,
  MESSAGES,
  isLocale,
  translate,
  type Locale,
} from '../../src/i18n/messages';
import {LOCALE_STORAGE_KEY, LocaleStore} from '../../src/i18n/locale-store';
import {memoryStorage} from '../helpers/test-backend';

describe('i18n 内核', () => {
  it('六语清单与原生语言名', () => {
    expect(LOCALES).toEqual(['zh-CN', 'zh-TW', 'en', 'ja', 'de', 'es']);
    expect(DEFAULT_LOCALE).toBe('zh-CN');
    for (const code of LOCALES) {
      expect(LANGUAGE_NAMES[code]).toBeTruthy();
    }
  });

  it('isLocale 只认六语', () => {
    for (const code of LOCALES) {
      expect(isLocale(code)).toBe(true);
    }
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });

  it('六语键集合与占位符集合一致', () => {
    const zhTable = MESSAGES['zh-CN'] as Record<string, string>;
    const keys = Object.keys(zhTable).sort();
    for (const code of LOCALES) {
      const table = MESSAGES[code] as Record<string, string>;
      expect(Object.keys(table).sort()).toEqual(keys);
      for (const key of keys) {
        const tokens = zhTable[key].match(/\{(\w+)\}/g) ?? [];
        for (const token of tokens) {
          expect(table[key]).toContain(token);
        }
      }
    }
  });

  it('translate 替换占位符、未知 key 回退 key 本身', () => {
    expect(translate('en', 'login.backend.current', {label: 'Go API'})).toBe(
      'Current backend: Go API',
    );
    expect(translate('ja', 'no.such.key')).toBe('no.such.key');
  });

  it('六语登录按钮文案互异且非空', () => {
    const words = LOCALES.map(code => translate(code, 'login.submit'));
    for (const word of words) {
      expect(word.length).toBeGreaterThan(0);
    }
    expect(new Set(words).size).toBe(LOCALES.length);
  });
});

describe('LocaleStore', () => {
  it('hydrate 读回合法值；select 写入持久化', async () => {
    const storage = memoryStorage();
    const store = new LocaleStore(storage);
    expect(await store.hydrate()).toBeNull();
    await store.select('en');
    expect(storage.map.get(LOCALE_STORAGE_KEY)).toBe('en');
    const again = new LocaleStore(storage);
    expect(await again.hydrate()).toBe('en');
  });

  it('hydrate 非法值自愈清除并返回 null', async () => {
    const storage = memoryStorage();
    storage.map.set(LOCALE_STORAGE_KEY, 'xx');
    const store = new LocaleStore(storage);
    expect(await store.hydrate()).toBeNull();
    expect(storage.map.has(LOCALE_STORAGE_KEY)).toBe(false);
  });

  it('select 非法 locale fail-fast', async () => {
    const store = new LocaleStore(memoryStorage());
    await expect(store.select('xx' as Locale)).rejects.toThrow(/locale/);
  });
});
