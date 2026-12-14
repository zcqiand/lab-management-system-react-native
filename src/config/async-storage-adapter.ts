/**
 * AsyncStorage → KeyValueStorage 薄适配（2026-12-15 RN 功能对齐 android 批）。
 * native 模块，autolinking——装依赖后必须重编 APK（docs/manual-test.md 注记）。
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {KeyValueStorage} from './backend-store';

export function createAsyncStorageAdapter(): KeyValueStorage {
  return {
    async get(key) {
      return AsyncStorage.getItem(key);
    },
    async set(key, value) {
      await AsyncStorage.setItem(key, value);
    },
    async remove(key) {
      await AsyncStorage.removeItem(key);
    },
  };
}
