/**
 * 任务分配队列 + 安排弹层渲染契约（T6，android AssignmentScreens.kt 同构）。
 * 行尾形状与取消安排调用形状照 android 源码转录：行第二行 =
 * (assigneeName · plannedTestDate | 未安排) · 环节标签；取消安排 = 清空两字段同一条保存路。
 * 锚文本（Maestro T8 依赖）：任务分配 / 安排检测 / 保存安排 / 保存中… / 取消安排 / 加载中…。
 * 业务交互用例挂 fnTest（M03.F02 行）；装配/渲染壳不挂（1.A⑯ 先例）。
 */
import React from 'react';
import {StyleSheet} from 'react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import {fnTest} from './fn';
import App from '../App';
import {AssignQueueScreen} from '../src/features/assign/assign-queue-screen';
import {AssignSheet} from '../src/features/assign/assign-sheet';
import type {ReceiptService} from '../src/features/receipts/receipt-service';
import type {SampleReceipt} from '../src/api/endpoints/model';
import {makeBackendStore} from './helpers/test-backend';
import {makeReceipt, makeReceiptService} from './helpers/test-service-stub';
import type {AuthService} from '../src/features/auth/auth-service';

function makeAssigneeReceipt(over: Partial<SampleReceipt> = {}): SampleReceipt {
  return {
    ...makeReceipt(),
    flowStatus: 'task_assignment',
    ...over,
  };
}

function makeService(over: Partial<ReceiptService> = {}): ReceiptService {
  return makeReceiptService({
    listReceipts: jest.fn().mockResolvedValue({
      items: [makeAssigneeReceipt()],
      page: 1,
      pageSize: 20,
      total: 1,
    }),
    ...over,
  });
}

describe('任务分配队列（T6）', () => {
  fnTest(['M03.F02.I01'], '队列 pin 分配中环节 + 行尾 未安排 · 分配中', async () => {
    const service = makeService();
    const screen = await render(
      <AssignQueueScreen service={service} onBack={jest.fn()} onOpenDetail={jest.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('任务分配')).toBeTruthy();
      expect(screen.getByText('WT-2026-0801-01')).toBeTruthy();
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'task_assignment'});
    expect(screen.getByText('未安排 · 分配中')).toBeTruthy();
  });

  fnTest(['M03.F02.I01'], '已安排行尾 姓名 · 计划日期 · 分配中', async () => {
    const service = makeService({
      listReceipts: jest.fn().mockResolvedValue({
        items: [
          makeAssigneeReceipt({assigneeName: '王五', plannedTestDate: '2026-12-20'}),
        ],
        page: 1,
        pageSize: 20,
        total: 1,
      }),
    });
    const screen = await render(
      <AssignQueueScreen service={service} onBack={jest.fn()} onOpenDetail={jest.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('王五 · 2026-12-20 · 分配中')).toBeTruthy();
    });
  });

  it('tap 返回 → onBack（装配面不挂 fn-ID；android AssignQueueHeader 同构）', async () => {
    const onBack = jest.fn();
    const service = makeService();
    const screen = await render(
      <AssignQueueScreen service={service} onBack={onBack} onOpenDetail={jest.fn()} />,
    );

    await waitFor(() => {
      expect(screen.getByText('任务分配')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => {
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  it('勾选框仅 task_assignment 行可选（pin 队列防御规则）；tap 行 → onOpenDetail(receipt)', async () => {
    const onOpenDetail = jest.fn();
    const service = makeService({
      listReceipts: jest.fn().mockResolvedValue({
        items: [
          makeAssigneeReceipt({id: 'r1'}),
          makeAssigneeReceipt({
            id: 'r2',
            commissionCode: 'WT-2026-0801-02',
            flowStatus: 'receiving',
          }), // 防御：pin 队列不该出现，出现也不可选
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      }),
    });
    const screen = await render(
      <AssignQueueScreen
        service={service}
        onBack={jest.fn()}
        onOpenDetail={onOpenDetail}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('WT-2026-0801-01')).toBeTruthy();
    });
    // 可选行勾选可切换（复选符 ☐→☑→☐ 翻转）
    await fireEvent.press(screen.getByTestId('assign-check-r1'));
    await waitFor(() => {
      expect(screen.getByText('☑')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('assign-check-r1'));
    await waitFor(() => {
      expect(screen.queryByText('☑')).toBeNull();
    });
    // 非 task_assignment 行勾选不可选：press 不产生 ☑（防御规则行为断言）
    await fireEvent.press(screen.getByTestId('assign-check-r2'));
    expect(screen.queryByText('☑')).toBeNull();
    await fireEvent.press(screen.getByText('WT-2026-0801-01'));
    await waitFor(() => {
      expect(onOpenDetail).toHaveBeenCalledTimes(1);
      expect(onOpenDetail.mock.calls[0][0].id).toBe('r1');
    });
  });
});

describe('队列批量操作（android 队列按钮组转录：提交无理由 + 退回带理由，REQ-2026-045 挂账批 A）', () => {
  function makeQueueService(over: Partial<ReceiptService> = {}): ReceiptService {
    return makeService({
      listReceipts: jest.fn().mockResolvedValue({
        items: [
          makeAssigneeReceipt({id: 'r1'}),
          makeAssigneeReceipt({id: 'r2', commissionCode: 'WT-2026-0801-02'}),
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      }),
      ...over,
    });
  }

  fnTest(
    ['M03.F02.I05'],
    '批量提交：勾选两行 → 提交 → actAssigning({ids,action:submit}) → 重查+选区清',
    async () => {
      const service = makeQueueService({
        actAssigning: jest.fn().mockResolvedValue([
          {id: 'r1', ok: true},
          {id: 'r2', ok: true},
        ]),
      });
      const screen = await render(
        <AssignQueueScreen
          service={service}
          onBack={jest.fn()}
          onOpenDetail={jest.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('已选 0 单')).toBeTruthy();
      });
      await fireEvent.press(screen.getByTestId('assign-check-r1'));
      await fireEvent.press(screen.getByTestId('assign-check-r2'));
      await waitFor(() => {
        expect(screen.getByText('已选 2 单')).toBeTruthy();
      });

      await fireEvent.press(screen.getByText('提交'));
      await waitFor(() => {
        expect(service.actAssigning).toHaveBeenCalledWith({
          ids: ['r1', 'r2'],
          action: 'submit',
        });
        expect(service.listReceipts).toHaveBeenCalledTimes(2); // 动作后重查
        expect(screen.getByText('已选 0 单')).toBeTruthy(); // 选区清（android selected.clear 同构）
      });
    },
  );

  fnTest(
    ['M03.F02.I05'],
    '批量退回：退回 → 确认退回弹窗（动作：退回 / 单数：2）→ 理由 → 确认 → actAssigning({ids,action:return,reason})',
    async () => {
      const service = makeQueueService({
        actAssigning: jest.fn().mockResolvedValue([
          {id: 'r1', ok: true},
          {id: 'r2', ok: true},
        ]),
      });
      const screen = await render(
        <AssignQueueScreen
          service={service}
          onBack={jest.fn()}
          onOpenDetail={jest.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('已选 0 单')).toBeTruthy();
      });
      await fireEvent.press(screen.getByTestId('assign-check-r1'));
      await fireEvent.press(screen.getByTestId('assign-check-r2'));
      await waitFor(() => {
        expect(screen.getByText('已选 2 单')).toBeTruthy();
      });

      await fireEvent.press(screen.getByText('退回'));
      await waitFor(() => {
        expect(screen.getByText('确认退回')).toBeTruthy(); // 弹窗标题 = 确认${label}
        expect(screen.getByText('动作：退回')).toBeTruthy();
        expect(screen.getByText('单数：2')).toBeTruthy();
      });

      await fireEvent.changeText(
        screen.getByPlaceholderText('退回理由'),
        '信息不全退回补正',
      );
      await fireEvent.press(screen.getByText('确认'));
      await waitFor(() => {
        expect(service.actAssigning).toHaveBeenCalledWith({
          ids: ['r1', 'r2'],
          action: 'return',
          reason: '信息不全退回补正',
        });
        expect(screen.getByText('已选 0 单')).toBeTruthy();
      });
    },
  );
});

describe('安排弹层 AssignSheet（T6）', () => {
  interface SheetHarness {
    screen: Awaited<ReturnType<typeof render>>;
    service: ReceiptService;
    onSave: jest.Mock;
    onCancel: jest.Mock;
    onSubmit: jest.Mock;
  }

  async function makeSheetHarness(
    over: {receipt?: Partial<SampleReceipt>} = {},
  ): Promise<SheetHarness> {
    const service = makeService();
    const onSave = jest.fn();
    const onCancel = jest.fn();
    const onSubmit = jest.fn();
    const screen = await render(
      <AssignSheet
        service={service}
        receipt={makeAssigneeReceipt(over.receipt)}
        onSave={onSave}
        onCancel={onCancel}
        onSubmit={onSubmit}
      />,
    );
    return {screen, service, onSave, onCancel, onSubmit};
  }

  fnTest(
    ['M03.F02.I01'],
    '弹层渲染 委托编号 + 姓名/日期预填 + 保存安排/取消安排',
    async () => {
      const {screen} = await makeSheetHarness({
        receipt: {assigneeName: '王五', plannedTestDate: '2026-12-20'},
      });

      expect(screen.getByText('安排检测')).toBeTruthy();
      expect(screen.getByText('WT-2026-0801-01')).toBeTruthy();
      expect(screen.getByDisplayValue('王五')).toBeTruthy();
      expect(screen.getByDisplayValue('2026-12-20')).toBeTruthy();
      expect(screen.getByText('保存安排')).toBeTruthy();
      expect(screen.getByText('取消安排')).toBeTruthy();
    },
  );

  fnTest(
    ['M03.F02.I01'],
    '填姓名日期 → 保存安排 → assignTask(id, {assigneeName, plannedTestDate}) → onSave',
    async () => {
      const {screen, service, onSave} = await makeSheetHarness();

      await fireEvent.changeText(screen.getByPlaceholderText('检测负责人姓名'), '王五');
      await fireEvent.changeText(
        screen.getByPlaceholderText('计划检测日期'),
        '2026-12-20',
      );
      await fireEvent.press(screen.getByText('保存安排'));

      await waitFor(() => {
        expect(service.assignTask).toHaveBeenCalledWith('r1', {
          assigneeName: '王五',
          plannedTestDate: '2026-12-20',
        });
        expect(onSave).toHaveBeenCalledTimes(1);
      });
    },
  );

  fnTest(
    ['M03.F02.I01'],
    '取消安排 → 清空两字段同一条保存路 assignTask(id, {assigneeName:"", plannedTestDate:""})',
    async () => {
      const {screen, service, onSave} = await makeSheetHarness({
        receipt: {assigneeName: '王五', plannedTestDate: '2026-12-20'},
      });

      await fireEvent.press(screen.getByText('取消安排'));
      await waitFor(() => {
        expect(service.assignTask).toHaveBeenCalledWith('r1', {
          assigneeName: '',
          plannedTestDate: '',
        });
        expect(onSave).toHaveBeenCalledTimes(1);
      });
    },
  );

  fnTest(
    ['M03.F02.I05'],
    '提交 → actAssigning({ids:[id], action:"submit"}) → onSubmit',
    async () => {
      const {screen, service, onSubmit} = await makeSheetHarness();

      await fireEvent.press(screen.getByText('提交'));
      await waitFor(() => {
        expect(service.actAssigning).toHaveBeenCalledWith({
          ids: ['r1'],
          action: 'submit',
        });
        expect(onSubmit).toHaveBeenCalledTimes(1);
      });
    },
  );

  it('取消 → onCancel 且零服务调用（装配面）', async () => {
    const {screen, service, onCancel} = await makeSheetHarness();

    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => expect(onCancel).toHaveBeenCalledTimes(1));
    expect(service.assignTask).not.toHaveBeenCalled();
    expect(service.actAssigning).not.toHaveBeenCalled();
  });
});

describe('App 任务分配路由（T6 装配面，不挂 fn-ID）', () => {
  function makeAuthService(): AuthService {
    return {
      login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
      me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
      refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
      switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
      logout: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('登录 → 任务分配入口 → 队列屏', async () => {
    const service = makeService();
    const screen = await render(
      <App
        authService={makeAuthService()}
        backendStore={await makeBackendStore('aspnetcore')}
        receiptService={service}
      />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => {
      expect(screen.getByText('任务分配')).toBeTruthy(); // 工作台入口
    });

    await fireEvent.press(screen.getByTestId('home-entry-assign'));
    await waitFor(() => {
      expect(screen.getByText('未安排 · 分配中')).toBeTruthy(); // 队列行
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'task_assignment'});
  });
});

describe('安排弹层布局（android fillMaxWidth 正典对齐，T8 用户实测「界面没有铺全」）', () => {
  it('弹层箱体不钉宽（android fillMaxWidth 同构）', async () => {
    const service = makeService();
    const screen = await render(
      <AssignSheet
        service={service}
        receipt={makeAssigneeReceipt()}
        onSave={jest.fn()}
        onCancel={jest.fn()}
        onSubmit={jest.fn()}
      />,
    );
    const title = screen.getByText('安排检测');
    const boxStyle = StyleSheet.flatten(title.parent!.props.style);
    expect(boxStyle.width).toBeUndefined();
  });
});
