import {describe, expect, it} from '@jest/globals';
import {KNOWN_BACKENDS, resolveBackendUrl} from '../src/config/backend-registry';

describe('KNOWN_BACKENDS（七栈注册表，正典镜像 react backend-config.ts）', () => {
  it('7 栈 key 顺序与 dev 端口逐字（multi-repo-family §6，5200 段）', () => {
    expect(KNOWN_BACKENDS.map(b => b.key)).toEqual([
      'nextjs',
      'aspnetcore',
      'springboot',
      'rails',
      'fastapi',
      'laravel',
      'go',
    ]);
    expect(KNOWN_BACKENDS.map(b => b.devBase)).toEqual([
      'http://10.0.2.2:5201',
      'http://10.0.2.2:5204',
      'http://10.0.2.2:5205',
      'http://10.0.2.2:5206',
      'http://10.0.2.2:5207',
      'http://10.0.2.2:5210',
      'http://10.0.2.2:5211',
    ]);
  });

  it('prod 域名 = lab-<key>.xiangru.uk（家族档案 lab.md SSOT）', () => {
    expect(KNOWN_BACKENDS.map(b => b.prodBase)).toEqual([
      'https://lab-nextjs.xiangru.uk',
      'https://lab-aspnetcore.xiangru.uk',
      'https://lab-springboot.xiangru.uk',
      'https://lab-rails.xiangru.uk',
      'https://lab-fastapi.xiangru.uk',
      'https://lab-laravel.xiangru.uk',
      'https://lab-go.xiangru.uk',
    ]);
  });

  it('label 正典（BACKEND_LABELS 逐字，android BackendSelectorTest 同款）', () => {
    const labels = Object.fromEntries(KNOWN_BACKENDS.map(b => [b.key, b.label]));
    expect(labels).toEqual({
      nextjs: 'Next.js API',
      aspnetcore: 'ASP.NET Core',
      springboot: 'Spring Boot',
      rails: 'Rails API',
      fastapi: 'FastAPI',
      laravel: 'Laravel',
      go: 'Go API',
    });
  });
});

describe('resolveBackendUrl', () => {
  it('dev 档返回 devBase', () => {
    expect(resolveBackendUrl('aspnetcore', false)).toBe('http://10.0.2.2:5204');
  });

  it('prod 档返回 prodBase', () => {
    expect(resolveBackendUrl('aspnetcore', true)).toBe(
      'https://lab-aspnetcore.xiangru.uk',
    );
  });

  it('未知 key throw（fail-fast，禁静默失效）', () => {
    expect(() => resolveBackendUrl('unknown', false)).toThrow(/未知后端 key/);
    expect(() => resolveBackendUrl('', false)).toThrow(/未知后端 key/);
  });
});
