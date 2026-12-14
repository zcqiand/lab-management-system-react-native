import {describe, expect, it} from '@jest/globals';
import {
  BACKEND_STORAGE_KEY,
  BackendStore,
  type KeyValueStorage,
} from '../src/config/backend-store';

function memoryStorage(): KeyValueStorage & {map: Map<string, string>} {
  const map = new Map<string, string>();
  return {
    map,
    async get(key) {
      return map.get(key) ?? null;
    },
    async set(key, value) {
      map.set(key, value);
    },
    async remove(key) {
      map.delete(key);
    },
  };
}

describe('BackendStore（AsyncStorage 持久化 + fail-fast）', () => {
  it('hydrate 空存储 → 未配置（禁默认兜底）', async () => {
    const store = new BackendStore(memoryStorage());
    await store.hydrate();
    expect(store.isConfigured).toBe(false);
    expect(store.selectedKey).toBeUndefined();
  });

  it('hydrate 合法 key → 已配置', async () => {
    const storage = memoryStorage();
    storage.map.set(BACKEND_STORAGE_KEY, 'aspnetcore');
    const store = new BackendStore(storage);
    await store.hydrate();
    expect(store.isConfigured).toBe(true);
    expect(store.selectedKey).toBe('aspnetcore');
  });

  it('hydrate 陈旧/非法 key → 视为未配置并清 storage（自愈，builder check 裁定）', async () => {
    const storage = memoryStorage();
    storage.map.set(BACKEND_STORAGE_KEY, 'msw');
    const store = new BackendStore(storage);
    await store.hydrate();
    expect(store.isConfigured).toBe(false);
    expect(store.selectedKey).toBeUndefined();
    expect(storage.map.has(BACKEND_STORAGE_KEY)).toBe(false);
  });

  it('select 空串 throw（配置空禁保存，ADR-0019）', async () => {
    const store = new BackendStore(memoryStorage());
    await expect(store.select('')).rejects.toThrow(/后端不能为空/);
  });

  it('select 注册表外 key throw', async () => {
    const store = new BackendStore(memoryStorage());
    await expect(store.select('nosuch')).rejects.toThrow(/未知后端 key/);
  });

  it('select 合法 key → 已配置且 storage 有值', async () => {
    const storage = memoryStorage();
    const store = new BackendStore(storage);
    await store.select('aspnetcore');
    expect(store.isConfigured).toBe(true);
    expect(store.selectedKey).toBe('aspnetcore');
    expect(storage.map.get(BACKEND_STORAGE_KEY)).toBe('aspnetcore');
  });

  it('clear → 未配置且 storage 清空', async () => {
    const storage = memoryStorage();
    const store = new BackendStore(storage);
    await store.select('go');
    await store.clear();
    expect(store.isConfigured).toBe(false);
    expect(store.selectedKey).toBeUndefined();
    expect(storage.map.has(BACKEND_STORAGE_KEY)).toBe(false);
  });
});
