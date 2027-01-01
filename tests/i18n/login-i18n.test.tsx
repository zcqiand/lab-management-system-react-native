/**
 * 登录页/配置页六语切换（2026-12-26 六语登录镜像波，TDD red-first）。
 * 选语言 → 文案立即切换 + 持久化 lab.locale；重挂载 hydrate 恢复；六语逐一无异常。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import App from '../../App';
import type {AuthService} from '../../src/features/auth/auth-service';
import {LOCALES, translate, type Locale} from '../../src/i18n/messages';
import {LOCALE_STORAGE_KEY, LocaleStore} from '../../src/i18n/locale-store';
import {makeBackendStore, memoryStorage} from '../helpers/test-backend';

function makeAuth(): AuthService {
  return {
    login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
    me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
    refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
    switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
    logout: jest.fn().mockResolvedValue(undefined),
  };
}

async function renderLogin(storage = memoryStorage(), expectedPlaceholder = '用户名') {
  const localeStore = new LocaleStore(storage);
  const screen = await render(
    <App
      authService={makeAuth()}
      backendStore={await makeBackendStore('aspnetcore')}
      localeStore={localeStore}
    />,
  );
  await waitFor(() =>
    expect(screen.getByPlaceholderText(expectedPlaceholder)).toBeTruthy(),
  );
  return {screen, storage};
}

async function pickLocale(
  screen: Awaited<ReturnType<typeof render>>,
  code: Locale,
): Promise<void> {
  await fireEvent.press(screen.getByTestId('language-switcher'));
  await waitFor(() => expect(screen.getByTestId(`locale-row-${code}`)).toBeTruthy());
  await fireEvent.press(screen.getByTestId(`locale-row-${code}`));
}

describe('六语登录（lab RN）', () => {
  it('默认 zh-CN：中文占位符/按钮 + 语言选择器可见', async () => {
    const {screen} = await renderLogin();
    expect(screen.getByPlaceholderText('用户名')).toBeTruthy();
    expect(screen.getByPlaceholderText('密码')).toBeTruthy();
    expect(screen.getByText('登录')).toBeTruthy();
    expect(screen.getByText('界面语言：简体中文')).toBeTruthy();
  });

  it('切到 English → 文案切换 + 持久化 lab.locale=en', async () => {
    const {screen, storage} = await renderLogin();
    await pickLocale(screen, 'en');
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Username')).toBeTruthy();
    });
    expect(screen.getByPlaceholderText('Password')).toBeTruthy();
    expect(screen.getByText('Sign in')).toBeTruthy();
    expect(screen.getByText('Current backend: ASP.NET Core')).toBeTruthy();
    expect(screen.getByText('Switch backend')).toBeTruthy();
    expect(screen.getByText('Reconfigure')).toBeTruthy();
    expect(screen.getByText('Language: English')).toBeTruthy();
    expect(storage.map.get(LOCALE_STORAGE_KEY)).toBe('en');
  });

  it('持久化回读：storage 预置 ja → 挂载即日文', async () => {
    const storage = memoryStorage();
    storage.map.set(LOCALE_STORAGE_KEY, 'ja');
    const {screen} = await renderLogin(storage, 'ユーザー名');
    expect(screen.getByText('ログイン')).toBeTruthy();
  });

  it('依次切换六语：文案逐一切换且无异常', async () => {
    const {screen, storage} = await renderLogin();
    for (const code of LOCALES) {
      await pickLocale(screen, code);
      await waitFor(() => {
        expect(
          screen.getByPlaceholderText(translate(code, 'login.username')),
        ).toBeTruthy();
      });
      expect(screen.getByText(translate(code, 'login.submit'))).toBeTruthy();
      expect(storage.map.get(LOCALE_STORAGE_KEY)).toBe(code);
    }
  }, 20000);

  it('后端切换 Modal 六语化（en：Select backend + 行选项）', async () => {
    const {screen} = await renderLogin();
    await pickLocale(screen, 'en');
    await waitFor(() => expect(screen.getByText('Switch backend')).toBeTruthy());
    await fireEvent.press(screen.getByText('Switch backend'));
    await waitFor(() => expect(screen.getByText('Select backend')).toBeTruthy());
    expect(screen.getByText(/Next\.js API · http:\/\/10\.0\.2\.2:5201/)).toBeTruthy();
  });
});

describe('六语配置页（lab RN）', () => {
  it('预置 en 且未配置后端 → Configuration / Save', async () => {
    const storage = memoryStorage();
    storage.map.set(LOCALE_STORAGE_KEY, 'en');
    const screen = await render(
      <App
        authService={makeAuth()}
        backendStore={await makeBackendStore()}
        localeStore={new LocaleStore(storage)}
      />,
    );
    await waitFor(() => expect(screen.getByText('Configuration')).toBeTruthy());
    expect(screen.getByText('Save')).toBeTruthy();
    expect(screen.getByText(/Next\.js API · /)).toBeTruthy();
  });
});
