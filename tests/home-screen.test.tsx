/**
 * Home 工作台渲染契约（T4，装配面不挂 fn-ID——1.A⑯ 先例）。
 * 锚文本（android HomeDashboard 同构，T8 Maestro 依赖）：实验室管理 / 登出 / 登出中… /
 * 接样列表 / 任务分配 / 报告审核 / 报告批准 / 工作台 / 租户 … · 成员 N / 切换租户 / 切换到 X / 取消。
 * RNTL v14：render/fireEvent 全 async。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import {HomeScreen} from '../src/features/home/home-screen';
import type {CurrentUser, MyTenant} from '../src/api/endpoints/model';

function makeUser(over: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: 'u1',
    username: 'alice',
    displayName: '爱丽丝',
    roleCode: 'LAB_ADMIN',
    ...over,
  };
}

function makeTenants(): MyTenant[] {
  return [
    {tenantId: 't1', code: 'T1', name: '一中实验室', roleIds: ['r1']},
    {tenantId: 't2', code: 'T2', name: '二中实验室', roleIds: ['r1']},
  ];
}

interface HomeHarness {
  screen: Awaited<ReturnType<typeof render>>;
  onLogout: jest.Mock;
  onNavigate: jest.Mock;
  onSwitchTenant: jest.Mock;
}

async function makeHomeHarness(
  over: {
    user?: CurrentUser;
    tenants?: MyTenant[];
    currentTenantId?: string;
    logoutImpl?: () => Promise<void>;
    switchImpl?: () => Promise<void>;
  } = {},
): Promise<HomeHarness> {
  const onLogout = jest.fn(over.logoutImpl ?? (() => Promise.resolve()));
  const onNavigate = jest.fn();
  const onSwitchTenant = jest.fn(over.switchImpl ?? (() => Promise.resolve()));
  const screen = await render(
    <HomeScreen
      user={over.user ?? makeUser()}
      tenants={over.tenants ?? makeTenants()}
      currentTenantId={over.currentTenantId ?? 't1'}
      backendLabel="ASP.NET Core"
      onLogout={onLogout}
      onNavigate={onNavigate}
      onSwitchTenant={onSwitchTenant}
    />,
  );
  return {screen, onLogout, onNavigate, onSwitchTenant};
}

describe('Home 工作台（T4）', () => {
  it('顶栏：实验室管理 + 后端徽标 + 登出；资料卡 displayName||username + roleCode', async () => {
    const {screen} = await makeHomeHarness();
    expect(screen.getByText('实验室管理')).toBeTruthy();
    expect(screen.getByText('ASP.NET Core')).toBeTruthy();
    expect(screen.getByText('爱丽丝')).toBeTruthy();
    expect(screen.getByText('LAB_ADMIN')).toBeTruthy();
    expect(screen.getByText('登出')).toBeTruthy();
  });

  it('displayName 缺省回退 username（|| 回退链）', async () => {
    const {screen} = await makeHomeHarness({user: makeUser({displayName: undefined})});
    expect(screen.getByText('alice')).toBeTruthy();
  });

  it('工作台 2×2 四入口：tap 接样列表 → onNavigate("receipts")，四键齐发', async () => {
    const {screen, onNavigate} = await makeHomeHarness();
    expect(screen.getByText('工作台')).toBeTruthy();
    expect(screen.getByText('接样列表')).toBeTruthy();
    expect(screen.getByText('任务分配')).toBeTruthy();
    expect(screen.getByText('报告审核')).toBeTruthy();
    expect(screen.getByText('报告批准')).toBeTruthy();

    await fireEvent.press(screen.getByText('接样列表'));
    await fireEvent.press(screen.getByText('任务分配'));
    await fireEvent.press(screen.getByText('报告审核'));
    await fireEvent.press(screen.getByText('报告批准'));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledTimes(4));
    expect(onNavigate).toHaveBeenNthCalledWith(1, 'receipts');
    expect(onNavigate).toHaveBeenNthCalledWith(2, 'assign');
    expect(onNavigate).toHaveBeenNthCalledWith(3, 'review');
    expect(onNavigate).toHaveBeenNthCalledWith(4, 'approval');
  });

  it('租户条「租户 一中实验室 · 成员 2」→ Modal 切换租户 → 切换到 二中实验室 → onSwitchTenant("t2")', async () => {
    const {screen, onSwitchTenant} = await makeHomeHarness();
    expect(screen.getByText('租户 一中实验室 · 成员 2')).toBeTruthy();

    await fireEvent.press(screen.getByText('租户 一中实验室 · 成员 2'));
    await waitFor(() => {
      expect(screen.getByText('切换租户')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('切换到 二中实验室'));
    await waitFor(() => expect(onSwitchTenant).toHaveBeenCalledWith('t2'));
  });

  it('切换租户失败上屏（终审 ⑧）：onSwitchTenant 拒绝 → 错误文案可见', async () => {
    const {screen} = await makeHomeHarness({
      switchImpl: () => Promise.reject(new Error('租户切换失败：无该成员关系')),
    });
    await fireEvent.press(screen.getByText('租户 一中实验室 · 成员 2'));
    await waitFor(() => {
      expect(screen.getByText('切换租户')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('切换到 二中实验室'));
    await waitFor(() => {
      expect(screen.getByText('租户切换失败：无该成员关系')).toBeTruthy();
    });
  });

  it('单租户：租户条点击不弹 Modal（无可切换租户）', async () => {
    const {screen} = await makeHomeHarness({
      tenants: [makeTenants()[0]],
      currentTenantId: 't1',
    });
    expect(screen.getByText('租户 一中实验室 · 成员 1')).toBeTruthy();

    await fireEvent.press(screen.getByText('租户 一中实验室 · 成员 1'));
    expect(screen.queryByText('切换租户')).toBeNull();
  });

  it('无成员关系：租户条显示「租户 — · 无成员关系」', async () => {
    const {screen} = await makeHomeHarness({tenants: [], currentTenantId: undefined});
    expect(screen.getByText('租户 — · 无成员关系')).toBeTruthy();
  });

  it('登出 busy：pending 期间 登出中… 可见且不重复触发', async () => {
    let resolveLogout: () => void = () => undefined;
    const {screen, onLogout} = await makeHomeHarness({
      logoutImpl: () =>
        new Promise<void>(resolve => {
          resolveLogout = resolve;
        }),
    });

    const pressLogout = fireEvent.press(screen.getByText('登出'));
    await waitFor(() => expect(screen.getByText('登出中…')).toBeTruthy());

    await fireEvent.press(screen.getByText('登出中…')); // RNTL 不查 disabled——handler 守卫兜底
    expect(onLogout).toHaveBeenCalledTimes(1);

    resolveLogout();
    await pressLogout;
  });
});
