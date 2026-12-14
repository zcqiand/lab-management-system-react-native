/**
 * 后端选择的持久化 store（2026-12-15 RN 功能对齐 android 批）。
 * 存储层可注入（KeyValueStorage）——生产走 AsyncStorage 适配器，测试走内存实现。
 * fail-fast 语义（ADR-0019，suite-hard-rules §1）：
 *   - select 空值/注册表外 key 直接 throw，禁默认兜底；
 *   - hydrate 读到陈旧/非法 key 视为未配置并清 storage（自愈）——
 *     android 静默归一 DEFAULT_KEY 的行为不镜像（suite 硬规则优先于规格权威镜像，
 *     spec builder check 裁定）。
 */
import {KNOWN_BACKENDS} from './backend-registry';

export interface KeyValueStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const BACKEND_STORAGE_KEY = 'backend.selected';

export class BackendStore {
  private readonly storage: KeyValueStorage;
  private selected: string | undefined;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  /** 启动时读一次持久化值；非法 key 自愈清除。 */
  async hydrate(): Promise<void> {
    const raw = await this.storage.get(BACKEND_STORAGE_KEY);

    if (!raw) {
      this.selected = undefined;
      return;
    }

    if (!KNOWN_BACKENDS.some(b => b.key === raw)) {
      this.selected = undefined;
      await this.storage.remove(BACKEND_STORAGE_KEY);
      return;
    }

    this.selected = raw;
  }

  get selectedKey(): string | undefined {
    return this.selected;
  }

  get isConfigured(): boolean {
    return this.selected !== undefined;
  }

  async select(key: string): Promise<void> {
    if (!key) {
      throw new Error('后端不能为空。禁止默认值兜底（suite-hard-rules §1，ADR-0019）。');
    }

    if (!KNOWN_BACKENDS.some(b => b.key === key)) {
      throw new Error(`未知后端 key: ${key}`);
    }

    this.selected = key;
    await this.storage.set(BACKEND_STORAGE_KEY, key);
  }

  async clear(): Promise<void> {
    this.selected = undefined;
    await this.storage.remove(BACKEND_STORAGE_KEY);
  }
}
