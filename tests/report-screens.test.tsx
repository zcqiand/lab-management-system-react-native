/**
 * 报告审核/批准队列 + 详情动作渲染契约（T7，android ReportPhase.kt/ReportWire.kt 同构）。
 * 标题/submitLabel/过滤标签照 android 源码转录：review=报告审核/审核通过/全部·未审核·已审核，
 * approval=报告批准/批准/全部·未批准·已批准；全部=不传 filter，not_yet/submitted。
 * 锚文本（Maestro T8 依赖）：报告审核 / 报告批准 / 审核通过 / 批准 / 退回 / 撤回 / 加载中…。
 * 业务交互用例挂 fnTest（M03.F05/F06 行）；装配/渲染壳不挂（1.A⑯ 先例）。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import {fnTest} from './fn';
import App from '../App';
import {ReportQueueScreen} from '../src/features/report-flow/report-queue-screen';
import {ReceiptDetailScreen} from '../src/features/receipts/receipt-detail-screen';
import type {ReportFlowService} from '../src/features/report-flow/report-flow-service';
import type {ReceiptService} from '../src/features/receipts/receipt-service';
import {makeReceipt, makeHistory, makeReceiptService} from './helpers/test-service-stub';
import {makeBackendStore} from './helpers/test-backend';
import type {AuthService} from '../src/features/auth/auth-service';

type CombinedService = ReportFlowService & Pick<ReceiptService, 'listReceipts'>;

function makeReportService(over: Partial<CombinedService> = {}): CombinedService {
  return {
    listReceipts: jest.fn().mockResolvedValue({
      items: [makeReceipt({flowStatus: 'review'})],
      page: 1,
      pageSize: 20,
      total: 1,
    }),
    getDetail: jest.fn().mockResolvedValue(makeReceipt()),
    getDetailAggregate: jest.fn().mockResolvedValue({
      receipt: makeReceipt(),
      history: makeHistory(),
    }),
    actReview: jest.fn().mockResolvedValue([]),
    actApprove: jest.fn().mockResolvedValue([]),
    ...over,
  };
}

describe('报告队列（T7）', () => {
  it('review：标题 报告审核 + pin {flowStatus:"review"}（全部=不传 filter）+ chips 三枚（壳）', async () => {
    const service = makeReportService();
    const screen = await render(
      <ReportQueueScreen
        service={service}
        phase="review"
        onBack={jest.fn()}
        onOpenDetail={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('报告审核')).toBeTruthy();
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'review'});
    expect(screen.getByText('全部')).toBeTruthy();
    expect(screen.getByText('未审核')).toBeTruthy();
    expect(screen.getByText('已审核')).toBeTruthy();
  });

  it('approval：标题 报告批准 + pin {flowStatus:"approval"} + chips 未批准/已批准（壳）', async () => {
    const service = makeReportService();
    const screen = await render(
      <ReportQueueScreen
        service={service}
        phase="approval"
        onBack={jest.fn()}
        onOpenDetail={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('报告批准')).toBeTruthy();
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'approval'});
    expect(screen.getByText('未批准')).toBeTruthy();
    expect(screen.getByText('已批准')).toBeTruthy();
  });

  fnTest(
    ['M03.F05.I04'],
    'review chips 切换重查：未审核→filter not_yet / 已审核→submitted / 全部→不传',
    async () => {
      const service = makeReportService();
      const screen = await render(
        <ReportQueueScreen
          service={service}
          phase="review"
          onBack={jest.fn()}
          onOpenDetail={jest.fn()}
        />,
      );
      await waitFor(() => {
        expect(screen.getByText('报告审核')).toBeTruthy();
      });

      await fireEvent.press(screen.getByText('未审核'));
      await waitFor(() => {
        expect(service.listReceipts).toHaveBeenLastCalledWith({
          flowStatus: 'review',
          filter: 'not_yet',
        });
      });
      await fireEvent.press(screen.getByText('已审核'));
      await waitFor(() => {
        expect(service.listReceipts).toHaveBeenLastCalledWith({
          flowStatus: 'review',
          filter: 'submitted',
        });
      });
      await fireEvent.press(screen.getByText('全部'));
      await waitFor(() => {
        expect(service.listReceipts).toHaveBeenLastCalledWith({flowStatus: 'review'});
      });
    },
  );

  fnTest(['M03.F06.I04'], 'approval chips 切换重查：未批准→filter not_yet', async () => {
    const service = makeReportService();
    const screen = await render(
      <ReportQueueScreen
        service={service}
        phase="approval"
        onBack={jest.fn()}
        onOpenDetail={jest.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('报告批准')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('未批准'));
    await waitFor(() => {
      expect(service.listReceipts).toHaveBeenLastCalledWith({
        flowStatus: 'approval',
        filter: 'not_yet',
      });
    });
  });

  it('tap 行 → onOpenDetail(id)（壳）', async () => {
    const onOpenDetail = jest.fn();
    const service = makeReportService();
    const screen = await render(
      <ReportQueueScreen
        service={service}
        phase="review"
        onBack={jest.fn()}
        onOpenDetail={onOpenDetail}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('WT-2026-0801-01 · 混凝土')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('WT-2026-0801-01 · 混凝土'));
    await waitFor(() => {
      expect(onOpenDetail).toHaveBeenCalledWith('r1');
    });
  });
});

describe('报告详情动作（T7，复用 ReceiptDetailScreen + reportAction）', () => {
  fnTest(
    ['M03.F05.I07'],
    '审核通过/退回/撤回 → actReview submit/return/withdraw',
    async () => {
      const actReview = jest.fn().mockResolvedValue([]);
      const service = makeReceiptService();
      const screen = await render(
        <ReceiptDetailScreen
          service={service}
          id="r1"
          onEdit={jest.fn()}
          onDeleted={jest.fn()}
          reportAction={{submitLabel: '审核通过', act: actReview}}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('审核通过')).toBeTruthy();
      });
      await fireEvent.press(screen.getByText('审核通过'));
      await waitFor(() => {
        expect(actReview).toHaveBeenCalledWith({ids: ['r1'], action: 'submit'});
      });
      await fireEvent.press(screen.getByText('退回'));
      await waitFor(() => {
        expect(actReview).toHaveBeenCalledWith({ids: ['r1'], action: 'return'});
      });
      await fireEvent.press(screen.getByText('撤回'));
      await waitFor(() => {
        expect(actReview).toHaveBeenCalledWith({ids: ['r1'], action: 'withdraw'});
      });
    },
  );

  fnTest(['M03.F06.I05'], '批准 → actApprove submit', async () => {
    const actApprove = jest.fn().mockResolvedValue([]);
    const service = makeReceiptService();
    const screen = await render(
      <ReceiptDetailScreen
        service={service}
        id="r1"
        onEdit={jest.fn()}
        onDeleted={jest.fn()}
        reportAction={{submitLabel: '批准', act: actApprove}}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('批准')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('批准'));
    await waitFor(() => {
      expect(actApprove).toHaveBeenCalledWith({ids: ['r1'], action: 'submit'});
    });
  });

  it('reportAction 缺省（接样详情）不渲染 审核通过/撤回（壳）', async () => {
    const service = makeReceiptService();
    const screen = await render(
      <ReceiptDetailScreen
        service={service}
        id="r1"
        onEdit={jest.fn()}
        onDeleted={jest.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('接样单详情')).toBeTruthy();
    });
    expect(screen.queryByText('审核通过')).toBeNull();
    expect(screen.queryByText('撤回')).toBeNull();
  });
});

describe('App 报告路由（T7 装配面，不挂 fn-ID）', () => {
  function makeAuthService(): AuthService {
    return {
      login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
      me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
      refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
      switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
      logout: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('登录 → 报告审核入口 → 审核队列；报告批准入口 → 批准队列', async () => {
    const service = makeReportService();
    const screen = await render(
      <App
        authService={makeAuthService()}
        backendStore={await makeBackendStore('aspnetcore')}
        reportService={service}
      />,
    );

    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => {
      expect(screen.getByText('报告审核')).toBeTruthy(); // 工作台入口
    });

    await fireEvent.press(screen.getByTestId('home-entry-review'));
    await waitFor(() => {
      expect(screen.getByText('未审核')).toBeTruthy(); // 队列 chips
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'review'});

    await fireEvent.press(screen.getByText('返回')); // 队列返回工作台
    await waitFor(() => {
      expect(screen.getByTestId('home-entry-approval')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('home-entry-approval'));
    await waitFor(() => {
      expect(screen.getByText('未批准')).toBeTruthy();
    });
    expect(service.listReceipts).toHaveBeenLastCalledWith({flowStatus: 'approval'});
  });
});
