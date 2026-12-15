/**
 * 登录屏渲染契约（Task 4，装配面不挂 fn-ID——1.A⑯ 人裁先例，不进 trace 不欠账）。
 *
 * 锚点全部是 Task 8 Maestro 依赖的可见文本：用户名/密码/登录/实验室管理/alice/登出。
 * auth 注入 mock——App 是 composition root，测试经可选 authService prop 注入。
 * RNTL v14：render/fireEvent 全 async（React 19 并发根），一律 await。
 */
import React from 'react';
import {StyleSheet} from 'react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import App from '../App';
import {LoginScreen} from '../src/features/auth/login-screen';
import type {AuthService} from '../src/features/auth/auth-service';
import {makeBackendStore} from './helpers/test-backend';

function makeAuthService(impl: Partial<AuthService> = {}): AuthService {
  return {
    login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
    me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
    refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
    switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
    logout: jest.fn().mockResolvedValue(undefined),
    ...impl,
  };
}

describe('登录屏（App 装配面）', () => {
  it('未登录默认渲染登录屏：用户名/密码/登录 可见', async () => {
    const auth = makeAuthService();
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    expect(screen.getByPlaceholderText('用户名')).toBeTruthy();
    expect(screen.getByPlaceholderText('密码')).toBeTruthy();
    expect(screen.getByText('登录')).toBeTruthy();
  });

  it('输入 alice/dev123456 登录成功 → 工作台 + 资料 alice', async () => {
    const auth = makeAuthService();
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));

    await waitFor(() => {
      expect(screen.getByText('实验室管理')).toBeTruthy(); // T4 起 home=HomeScreen 工作台
    });
    expect(screen.getByText('alice')).toBeTruthy();
    expect(auth.login).toHaveBeenCalledTimes(1);
  });

  it('登录失败：错误文本原样透出', async () => {
    const auth = makeAuthService({
      login: jest.fn().mockRejectedValue(new Error('登录失败')),
    });
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));

    await waitFor(() => {
      expect(screen.getByText('登录失败')).toBeTruthy();
    });
  });

  it('已登录后登出 → 回登录屏', async () => {
    const auth = makeAuthService();
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => expect(screen.getByText('实验室管理')).toBeTruthy());

    await fireEvent.press(screen.getByText('登出'));
    await waitFor(() => expect(screen.getByPlaceholderText('用户名')).toBeTruthy());
  });

  it('登出进行中：登出中… 可见且不重复触发登出', async () => {
    let resolveLogout: () => void = () => undefined;
    const auth = makeAuthService({
      logout: jest.fn(
        () =>
          new Promise<void>(resolve => {
            resolveLogout = resolve;
          }),
      ),
    });
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => expect(screen.getByText('实验室管理')).toBeTruthy());

    // pending promise 期间 fireEvent.press 不落定（v14 act 等 handler 链）——
    // 先派发不 await，断言 busy 态，再放行 promise 收尾。
    const pressLogout = fireEvent.press(screen.getByText('登出'));
    await waitFor(() => expect(screen.getByText('登出中…')).toBeTruthy());

    await fireEvent.press(screen.getByText('登出中…')); // RNTL 不查 disabled——handler 自身守卫兜底
    expect(auth.logout).toHaveBeenCalledTimes(1);

    resolveLogout();
    await pressLogout;
    await waitFor(() => expect(screen.getByPlaceholderText('用户名')).toBeTruthy());
  }, 15000);

  it('空白入参 fail-fast 上屏，不发请求', async () => {
    const auth = makeAuthService();
    const screen = await render(
      <App authService={auth} backendStore={await makeBackendStore('aspnetcore')} />,
    );

    await fireEvent.press(screen.getByText('登录'));

    const message = await waitFor(() => screen.getByText(/不能为空/));
    expect(message).toBeTruthy();
    expect(auth.login).not.toHaveBeenCalled();
  });
});

describe('后端切换器（T3）', () => {
  interface SwitcherHarness {
    screen: Awaited<ReturnType<typeof render>>;
    onSwitchBackend: jest.Mock;
    onReconfigure: jest.Mock;
  }

  async function makeSwitcherHarness(): Promise<SwitcherHarness> {
    const onSwitchBackend = jest.fn();
    const onReconfigure = jest.fn();
    const screen = await render(
      <LoginScreen
        authService={makeAuthService()}
        onLoggedIn={jest.fn()}
        backendKey="aspnetcore"
        backendLabel="ASP.NET Core"
        onSwitchBackend={onSwitchBackend}
        onReconfigure={onReconfigure}
      />,
    );
    return {screen, onSwitchBackend, onReconfigure};
  }

  it('登录屏渲染当前后端 label + 切换后端 + 重新配置', async () => {
    const {screen} = await makeSwitcherHarness();
    expect(screen.getByText('当前后端：ASP.NET Core')).toBeTruthy();
    expect(screen.getByText('切换后端')).toBeTruthy();
    expect(screen.getByText('重新配置')).toBeTruthy();
  });

  it('tap 切换后端 → Modal 7 行 → tap Next.js 行 → onSwitchBackend("nextjs")', async () => {
    const {screen, onSwitchBackend} = await makeSwitcherHarness();
    await fireEvent.press(screen.getByText('切换后端'));
    await waitFor(() => {
      expect(screen.getByText('Next.js API · http://10.0.2.2:5201')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText(/Next\.js API/));
    await waitFor(() => expect(onSwitchBackend).toHaveBeenCalledWith('nextjs'));
  });

  it('同值行 disabled：press ASP.NET Core 行不触发 onSwitchBackend', async () => {
    const {screen, onSwitchBackend} = await makeSwitcherHarness();
    await fireEvent.press(screen.getByText('切换后端'));
    await waitFor(() => {
      expect(screen.getByTestId('switch-row-aspnetcore')).toBeTruthy();
    });
    // 用 testID 精确取 Modal 行——文本正则会同时命中「当前后端：ASP.NET Core」
    await fireEvent.press(screen.getByTestId('switch-row-aspnetcore'));
    expect(onSwitchBackend).not.toHaveBeenCalled();
  });

  it('重新配置 → onReconfigure 调用', async () => {
    const {screen, onReconfigure} = await makeSwitcherHarness();
    await fireEvent.press(screen.getByText('重新配置'));
    await waitFor(() => expect(onReconfigure).toHaveBeenCalledTimes(1));
  });
});

describe('登录屏布局（android 正典对齐：fillMaxWidth + 24dp，T8 用户实测「界面没有铺全」）', () => {
  it('输入框不钉宽（android fillMaxWidth 同构）', async () => {
    const screen = await render(
      <LoginScreen
        authService={makeAuthService()}
        onLoggedIn={() => undefined}
        backendKey="aspnetcore"
        backendLabel="ASP.NET Core"
        onSwitchBackend={() => undefined}
        onReconfigure={() => undefined}
      />,
    );
    const inputStyle = StyleSheet.flatten(
      screen.getByPlaceholderText('用户名').props.style,
    );
    expect(inputStyle.width).toBeUndefined();
  });

  it('屏根无 alignItems center 挤压（App 根同款指纹），横向 24dp 内边距', async () => {
    const screen = await render(
      <LoginScreen
        authService={makeAuthService()}
        onLoggedIn={() => undefined}
        backendKey="aspnetcore"
        backendLabel="ASP.NET Core"
        onSwitchBackend={() => undefined}
        onReconfigure={() => undefined}
      />,
    );
    const hint = screen.getByText('当前后端：ASP.NET Core');
    const rootStyle = StyleSheet.flatten(hint.parent!.props.style);
    expect(rootStyle.alignItems).not.toBe('center');
    expect(rootStyle.paddingHorizontal).toBe(24);
  });
});

describe('登录 busy 守卫（终审 Important-3：busy 期间切后端=旧 token 打新栈）', () => {
  it('登录 promise 未决期间 tap 切换后端 → onSwitchBackend 不触发；落定后可切', async () => {
    let resolveLogin!: (u: {id: string; username: string}) => void;
    const auth = makeAuthService({
      login: jest.fn(
        () =>
          new Promise<{id: string; username: string}>(resolve => {
            resolveLogin = resolve;
          }),
      ),
    });
    const onSwitchBackend = jest.fn();
    const screen = await render(
      <LoginScreen
        authService={auth}
        onLoggedIn={() => undefined}
        backendKey="aspnetcore"
        backendLabel="ASP.NET Core"
        onSwitchBackend={onSwitchBackend}
        onReconfigure={() => undefined}
      />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    const pressLogin = fireEvent.press(screen.getByText('登录')); // 派发不 await（pending 指纹）
    await waitFor(() => {
      expect(screen.getByText('登录中…')).toBeTruthy(); // busy 落定（waitFor 的 act 顺带 flush）
    });
    await fireEvent.press(screen.getByText('切换后端')); // busy 守卫拦——Modal 不开
    expect(onSwitchBackend).not.toHaveBeenCalled();
    expect(screen.queryByText('选择后端')).toBeNull();

    resolveLogin({id: 'u1', username: 'alice'});
    await pressLogin; // 收尾放行
    await waitFor(() => {
      expect(screen.getByText('登录')).toBeTruthy(); // busy 解除（登录中… 退回 登录）
    });
    await fireEvent.press(screen.getByText('切换后端'));
    await waitFor(() => {
      expect(screen.getByTestId('switch-row-nextjs')).toBeTruthy(); // busy 已解除，Modal 可开
    });
    await fireEvent.press(screen.getByTestId('switch-row-nextjs'));
    await waitFor(() => {
      expect(onSwitchBackend).toHaveBeenCalledTimes(1);
    });
  });
});
