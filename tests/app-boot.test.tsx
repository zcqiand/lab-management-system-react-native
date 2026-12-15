/**
 * App 四态路由契约（T2，装配面不挂 fn-ID——1.A⑯ 先例）。
 * 四态 = hydrating / unconfigured / login / home（spec builder check 裁定）。
 * 注入口：authService + backendStore 双件（composition root 测试缝）。
 * RNTL v14：render/fireEvent 全 async。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import App from '../App';
import type {AuthService} from '../src/features/auth/auth-service';
import type {Session} from '../src/session/session';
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

/** Session mock：clear/spy 可观测（T3 切后端清会话断言用）。 */
function makeSessionMock(): Session {
  return {
    snapshot: jest.fn(() => null),
    applyLogin: jest.fn(),
    applySession: jest.fn(),
    applyRefresh: jest.fn(),
    applySwitchTenant: jest.fn(),
    clear: jest.fn(),
    authHeaders: jest.fn(() => {
      throw new Error('未登录：无 token 不得发鉴权请求');
    }),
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

  it('登录屏态切换后端 → 停在登录屏 + 旧会话失效（session.clear 已调）+ store 已切', async () => {
    const auth = makeAuthService();
    const store = await makeBackendStore('aspnetcore');
    const session = makeSessionMock();
    const screen = await render(
      <App authService={auth} backendStore={store} session={session} />,
    );

    await waitFor(() => expect(screen.getByPlaceholderText('用户名')).toBeTruthy());

    // 切换后端：Modal → Next.js 行 → 仍在登录屏（换后端后端，未登录所以无 home 可回）
    await fireEvent.press(screen.getByText('切换后端'));
    await waitFor(() => {
      expect(screen.getByText('Next.js API · http://10.0.2.2:5201')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText(/Next\.js API/));

    await waitFor(() => {
      expect(screen.getByText('当前后端：Next.js API')).toBeTruthy();
    });
    expect(screen.getByPlaceholderText('用户名')).toBeTruthy(); // 仍在登录屏
    expect(store.selectedKey).toBe('nextjs'); // store 已切
    expect(session.clear).toHaveBeenCalledTimes(1); // 旧会话失效——切后端必清会话
    expect(screen.queryByText('配置')).toBeNull(); // 不误入配置屏（reconfigure 才去）
  });
});

describe('hydrate 异常降级（终审 Important-4：存储抛错不得永久卡 加载中…）', () => {
  it('storage.get 抛错 → 降级 unconfigured 配置屏', async () => {
    const broken: KeyValueStorage = {
      get: jest.fn().mockRejectedValue(new Error('存储不可用')),
      set: jest.fn().mockResolvedValue(undefined),
      remove: jest.fn().mockResolvedValue(undefined),
    };
    const screen = await render(
      <App authService={makeAuthService()} backendStore={new BackendStore(broken)} />,
    );
    await waitFor(() => {
      expect(screen.getByText('配置')).toBeTruthy();
    });
  });
});
