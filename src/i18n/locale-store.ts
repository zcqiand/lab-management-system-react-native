/**
 * 界面语言持久化 store（2026-12-26 六语登录镜像波）。
 * 存储层复用 KeyValueStorage（生产 AsyncStorage 适配器，测试内存实现）。
 * 非法存储值自愈清除并回缺省（与 BackendStore hydrate 同纪律）；select 非法
 * locale fail-fast（suite-hard-rules §1，禁默认值兜底）。
 */
import type {KeyValueStorage} from '../config/backend-store';
import {isLocale, type Locale} from './messages';

export const LOCALE_STORAGE_KEY = 'lab.locale';

export class LocaleStore {
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  /** 启动读一次持久化语言；缺省返回 null（调用方用默认 zh-CN）；非法值自愈清除。 */
  async hydrate(): Promise<Locale | null> {
    const raw = await this.storage.get(LOCALE_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    if (!isLocale(raw)) {
      await this.storage.remove(LOCALE_STORAGE_KEY);
      return null;
    }
    return raw;
  }

  async select(locale: Locale): Promise<void> {
    if (!isLocale(locale)) {
      throw new Error(`未知语言 locale: ${locale}`);
    }
    await this.storage.set(LOCALE_STORAGE_KEY, locale);
  }
}
