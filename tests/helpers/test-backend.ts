import {setBackendKeyReader} from '../../src/config/app-config';
import {BackendStore, type KeyValueStorage} from '../../src/config/backend-store';

export function wireTestBackend(): void {
  setBackendKeyReader(() => 'aspnetcore');
}

/** 内存 KeyValueStorage（App 装配面测试注 BackendStore 用）。 */
export function memoryStorage(): KeyValueStorage & {map: Map<string, string>} {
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

/** 真 BackendStore + 内存存储；preselect 走 select() 正门（持久化语义一并生效）。 */
export async function makeBackendStore(preselect?: string): Promise<BackendStore> {
  const store = new BackendStore(memoryStorage());
  if (preselect) {
    await store.select(preselect);
  }
  return store;
}
