/**
 * App 四态路由契约（T2，装配面不挂 fn-ID——1.A⑯ 先例）。
 * 四态 = hydrating / unconfigured / login / home（spec builder check 裁定）。
 * 注入口：authService + backendStore 双件（composition root 测试缝）。
 * RNTL v14：render/fireEvent 全 async。
 */
import React from 'react';
import {render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import App from '../App';
import type {AuthService} from '../src/features/auth/auth-service';
import {BackendStore, type KeyValueStorage} from '../src/config/backend-store';
import {makeBackendStore} from './helpers/test-backend';

function makeAuthService(): AuthService {
  return {
    login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
    me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
    refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
    switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
    logout: jest.fn().mockResolvedValue(undefined),
  };
}

/** 永不落定的 storage.get——钉死「hydrate 完成前」窗口。 */
function blockedStorage(): KeyValueStorage {
  return {
    async get() {
      return new Promise<string | null>(() => undefined);
    },
    async set() {
      return undefined;
    },
    async remove() {
      return undefined;
    },
  };
}

describe('App 四态路由', () => {
  it('hydrate 未完成：屏面只有 加载中…，无用户名输入框无配置项（不发请求不渲染路由）', async () => {
    const store = new BackendStore(blockedStorage());
    const screen = await render(
      <App authService={makeAuthService()} backendStore={store} />,
    );

    expect(screen.getByText('加载中…')).toBeTruthy();
    expect(screen.queryByPlaceholderText('用户名')).toBeNull();
    expect(screen.queryByText('配置')).toBeNull();
  });

  it('空存储 → 配置屏（禁默认兜底）', async () => {
    const store = await makeBackendStore();
    const screen = await render(
      <App authService={makeAuthService()} backendStore={store} />,
    );

    await waitFor(() => expect(screen.getByText('配置')).toBeTruthy());
    expect(screen.getByText('Next.js API · http://10.0.2.2:5201')).toBeTruthy();
    expect(screen.queryByPlaceholderText('用户名')).toBeNull();
  });

  it('已选 aspnetcore → 登录屏（不闪配置屏）', async () => {
    const store = await makeBackendStore('aspnetcore');
    const screen = await render(
      <App authService={makeAuthService()} backendStore={store} />,
    );

    await waitFor(() => expect(screen.getByPlaceholderText('用户名')).toBeTruthy());
    expect(screen.queryByText('配置')).toBeNull();
  });
});
