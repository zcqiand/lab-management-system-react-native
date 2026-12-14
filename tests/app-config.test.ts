import {afterEach, describe, expect, it} from '@jest/globals';
import {
  apiBaseUrl,
  rulesApiBaseUrl,
  rulesBaseUrlFor,
  setBackendKeyReader,
} from '../src/config/app-config';

describe('apiBaseUrl（运行时后端 key reader 接线，env 烘焙退役）', () => {
  afterEach(() => {
    // 每例后拆线，模拟「未配置」态（模块级 reader 状态复位）
    setBackendKeyReader(() => undefined);
  });

  it('未接线 reader → throw 后端未配置（fail-fast，禁默认值兜底）', () => {
    expect(() => apiBaseUrl()).toThrow(/后端未配置/);
  });

  it('接线 aspnetcore → jest __DEV__ 恒 true 走 dev 表（10.0.2.2）', () => {
    setBackendKeyReader(() => 'aspnetcore');
    expect(apiBaseUrl()).toBe('http://10.0.2.2:5204');
  });

  it('接线陈旧 key → throw 未知后端（禁静默失效）', () => {
    setBackendKeyReader(() => 'nosuch');
    expect(() => apiBaseUrl()).toThrow(/未知后端 key/);
  });
});

describe('rulesApiBaseUrl（rules 域派生化——不用户选，随选中后端是否 prod 派生）', () => {
  afterEach(() => {
    setBackendKeyReader(() => undefined);
  });

  it('未配置同样 throw（Review Focus 钉死：rules 域例外不通融）', () => {
    expect(() => rulesApiBaseUrl()).toThrow(/后端未配置/);
  });

  it('已配置 → dev 表 10.0.2.2:5214', () => {
    setBackendKeyReader(() => 'aspnetcore');
    expect(rulesApiBaseUrl()).toBe('http://10.0.2.2:5214');
  });
});

describe('rulesBaseUrlFor（纯函数，不依赖配置态）', () => {
  it('dev → 10.0.2.2:5214；prod → lab-rules.xiangru.uk', () => {
    expect(rulesBaseUrlFor(false)).toBe('http://10.0.2.2:5214');
    expect(rulesBaseUrlFor(true)).toBe('https://lab-rules.xiangru.uk');
  });
});
