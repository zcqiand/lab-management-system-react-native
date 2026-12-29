/**
 * i18n React 上下文（2026-12-26 六语登录镜像波）。
 * App 根部挂 I18nProvider（hydrate 持久化语言）；未包 Provider 的组件测试缺省
 * zh-CN + noop，既有直接 render 组件断言不动。
 */
import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import {DEFAULT_LOCALE, isLocale, translate, type Locale} from './messages';
import type {LocaleStore} from './locale-store';

export interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
});

interface I18nProviderProps {
  store: LocaleStore;
  children: React.ReactNode;
}

export function I18nProvider({store, children}: I18nProviderProps): React.JSX.Element {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const saved = await store.hydrate();
        if (alive && saved && isLocale(saved)) {
          setLocaleState(saved);
        }
      } catch {
        // 存储层故障保持默认 zh-CN（hydrate 异常不阻断启动，BackendStore 同款降级）
      }
    })();
    return () => {
      alive = false;
    };
  }, [store]);

  const setLocale = useCallback(
    (next: Locale): void => {
      if (!isLocale(next)) {
        return;
      }
      setLocaleState(next);
      void store.select(next).catch(() => {
        // 写持久化失败仅内存生效（隐私模式/存储故障不阻断切换）
      });
    },
    [store],
  );

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string =>
      translate(locale, key, params),
    [locale],
  );

  return (
    <I18nContext.Provider value={{locale, setLocale, t}}>{children}</I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
