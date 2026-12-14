/**
 * 配置屏渲染契约（T2，装配面不挂 fn-ID——1.A⑯ 先例，不进 trace 不欠账）。
 * 锚文本：配置 / 保存 / 7 行 `label · base` / ✓ 选中标记——Maestro T8 依赖。
 * RNTL v14：render/fireEvent 全 async。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import {ConfigScreen} from '../src/features/config/config-screen';
import {KNOWN_BACKENDS} from '../src/config/backend-registry';

describe('ConfigScreen（首启强制配置屏）', () => {
  it('渲染 7 行 label · devBase（正典七栈）', async () => {
    const onSave = jest.fn();
    const screen = await render(
      <ConfigScreen backends={KNOWN_BACKENDS} onSave={onSave} />,
    );

    for (const b of KNOWN_BACKENDS) {
      expect(screen.getByText(`${b.label} · ${b.devBase}`)).toBeTruthy();
    }
  });

  it('未选中时「保存」disabled，press 不触发 onSave', async () => {
    const onSave = jest.fn();
    const screen = await render(
      <ConfigScreen backends={KNOWN_BACKENDS} onSave={onSave} />,
    );

    await fireEvent.press(screen.getByText('保存'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('tap aspnetcore 行 → 保存 enabled → onSave(aspnetcore)', async () => {
    const onSave = jest.fn();
    const screen = await render(
      <ConfigScreen backends={KNOWN_BACKENDS} onSave={onSave} />,
    );

    await fireEvent.press(screen.getByText(/ASP\.NET Core · /));
    await fireEvent.press(screen.getByText('保存'));
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('aspnetcore'));
  });

  it('当前选中行带 ✓（selectedKey=go）', async () => {
    const onSave = jest.fn();
    const screen = await render(
      <ConfigScreen backends={KNOWN_BACKENDS} selectedKey="go" onSave={onSave} />,
    );

    expect(screen.getByText(/^✓ Go API · /)).toBeTruthy();
  });
});
