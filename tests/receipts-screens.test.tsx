/**
 * 接样三屏渲染契约（T5：列表/详情/表单，android ReceiptListScreens.kt +
 * ReceiptScreens.kt 同构）。
 *
 * 锚文本（Maestro T8 依赖）：接样单 / 新建接样 / 接样单详情 / 流程历史 /
 * 接样信息 / 编辑 / 删除 / 删除中… / 提交 / 退回 / 保存 / 保存中… / 返回。
 * 业务交互用例挂 fnTest（M03.F01 行）；装配/渲染壳用例不挂（1.A⑯ 先例）。
 * RNTL v14：render/fireEvent 全 async。
 */
import React from 'react';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import {describe, expect, it} from '@jest/globals';
import {fnTest} from './fn';
import App from '../App';
import {ReceiptsListScreen} from '../src/features/receipts/receipts-list-screen';
import {ReceiptDetailScreen} from '../src/features/receipts/receipt-detail-screen';
import {ReceiptFormScreen} from '../src/features/receipts/receipt-form-screen';
import type {ReceiptService} from '../src/features/receipts/receipt-service';
import {makeBackendStore} from './helpers/test-backend';
import {makeReceipt, makeReceiptService} from './helpers/test-service-stub';
import type {AuthService} from '../src/features/auth/auth-service';

/** 本文件消费面默认拒绝未消费动作（误用即红）——共享 stub 收敛（终审 ⑦），防御保留。 */
function makeService(over: Partial<ReceiptService> = {}): ReceiptService {
  return makeReceiptService({
    assignTask: jest.fn().mockRejectedValue(new Error('本测试未消费 assignTask')),
    actAssigning: jest.fn().mockRejectedValue(new Error('本测试未消费 actAssigning')),
    ...over,
  });
}

describe('接样列表屏（T5）', () => {
  fnTest(
    ['M03.F01.I01'],
    '列表 pin 接样中环节过滤 + 行渲染编号·类别 + 环节标签',
    async () => {
      const service = makeService();
      const screen = await render(
        <ReceiptsListScreen
          service={service}
          onBack={jest.fn()}
          onOpenDetail={jest.fn()}
          onNew={jest.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('WT-2026-0801-01 · 混凝土')).toBeTruthy();
      });
      expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'receiving'});
      expect(screen.getByText('接样中')).toBeTruthy();
    },
  );

  it('tap 返回 → onBack（装配面不挂 fn-ID；android ReceiptsListHeader 同构）', async () => {
    const onBack = jest.fn();
    const service = makeService();
    const screen = await render(
      <ReceiptsListScreen
        service={service}
        onBack={onBack}
        onOpenDetail={jest.fn()}
        onNew={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('接样单')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => {
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });

  it('tap 行 → onOpenDetail(id)；新建接样 → onNew（装配面不挂 fn-ID）', async () => {
    const onOpenDetail = jest.fn();
    const onNew = jest.fn();
    const service = makeService();
    const screen = await render(
      <ReceiptsListScreen
        service={service}
        onBack={jest.fn()}
        onOpenDetail={onOpenDetail}
        onNew={onNew}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('接样单')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('新建接样'));
    await fireEvent.press(screen.getByText('WT-2026-0801-01 · 混凝土'));
    await waitFor(() => {
      expect(onNew).toHaveBeenCalledTimes(1);
      expect(onOpenDetail).toHaveBeenCalledWith('r1');
    });
  });
});

describe('接样列表批量操作（android ReceiptsActSection 转录，REQ-2026-045 挂账批 A）', () => {
  function makeListService(over: Partial<ReceiptService> = {}): ReceiptService {
    return makeService({
      listReceipts: jest.fn().mockResolvedValue({
        items: [
          makeReceipt({id: 'r1'}),
          makeReceipt({id: 'r2', commissionCode: 'WT-2026-0801-02'}),
        ],
        page: 1,
        pageSize: 20,
        total: 2,
      }),
      ...over,
    });
  }

  fnTest(
    ['M03.F01.I01'],
    '批量提交：勾选两行 → 已选 2 单 → 提交 → actReceiving({ids,action:submit}) → 重查+选区清',
    async () => {
      const service = makeListService({
        actReceiving: jest.fn().mockResolvedValue([
          {id: 'r1', ok: true},
          {id: 'r2', ok: true},
        ]),
      });
      const screen = await render(
        <ReceiptsListScreen
          service={service}
          onBack={jest.fn()}
          onOpenDetail={jest.fn()}
          onNew={jest.fn()}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('已选 0 单')).toBeTruthy();
      });
      await fireEvent.press(screen.getByTestId('receipt-check-r1'));
      await fireEvent.press(screen.getByTestId('receipt-check-r2'));
      await waitFor(() => {
        expect(screen.getByText('已选 2 单')).toBeTruthy();
      });

      await fireEvent.press(screen.getByText('提交'));
      await waitFor(() => {
        expect(service.actReceiving).toHaveBeenCalledWith({
          ids: ['r1', 'r2'],
          action: 'submit',
        });
        expect(service.listReceipts).toHaveBeenCalledTimes(2); // 动作后重查
        expect(screen.getByText('已选 0 单')).toBeTruthy(); // 选区清（android selected.clear 同构）
      });
    },
  );

  it('批量提交部分失败：失败单逐条红字上屏，选区仍清（android 拼接同构，装配面）', async () => {
    const service = makeListService({
      actReceiving: jest.fn().mockResolvedValue([
        {id: 'r1', ok: true},
        {id: 'r2', ok: false, message: '状态不允许'},
      ]),
    });
    const screen = await render(
      <ReceiptsListScreen
        service={service}
        onBack={jest.fn()}
        onOpenDetail={jest.fn()}
        onNew={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('已选 0 单')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('receipt-check-r1'));
    await fireEvent.press(screen.getByTestId('receipt-check-r2'));
    await waitFor(() => {
      expect(screen.getByText('已选 2 单')).toBeTruthy();
    });

    await fireEvent.press(screen.getByText('提交'));
    await waitFor(() => {
      expect(screen.getByText('r2：状态不允许')).toBeTruthy();
      expect(screen.getByText('已选 0 单')).toBeTruthy(); // API 成功即清选区，部分失败不例外
    });
  });

  it('空选区提交不触发 actReceiving（handler 守卫兜底，装配面）', async () => {
    const service = makeListService();
    const screen = await render(
      <ReceiptsListScreen
        service={service}
        onBack={jest.fn()}
        onOpenDetail={jest.fn()}
        onNew={jest.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByText('已选 0 单')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('提交'));
    expect(service.actReceiving).not.toHaveBeenCalled();
  });
});

describe('接样详情屏（T5）', () => {
  fnTest(['M03.F01.I02', 'M03.F01.I06'], '聚合渲染全字段 + 流程历史 2 条', async () => {
    const service = makeService();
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
    expect(screen.getByText('WT-2026-0801-01')).toBeTruthy();
    expect(screen.getByText('现场取样')).toBeTruthy();
    expect(screen.getByText('流程历史')).toBeTruthy();
    expect(screen.getByText('2026-12-15T11:00:00Z · 张三')).toBeTruthy();
    expect(screen.getByText('2026-12-15T12:00:00Z · 李四')).toBeTruthy();
    expect(service.getReceipt).toHaveBeenCalledWith('r1');
    expect(service.getReceiptHistory).toHaveBeenCalledWith('r1');
  });

  fnTest(
    ['M03.F01.I08'],
    'receiving 阶段：提交 → actReceiving submit / 退回 → actReceiving return',
    async () => {
      const service = makeService();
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
      await fireEvent.press(screen.getByText('提交'));
      await waitFor(() => {
        expect(service.actReceiving).toHaveBeenCalledWith({
          ids: ['r1'],
          action: 'submit',
        });
      });
      await fireEvent.press(screen.getByText('退回'));
      await waitFor(() => {
        expect(service.actReceiving).toHaveBeenCalledWith({
          ids: ['r1'],
          action: 'return',
        });
      });
    },
  );

  fnTest(
    ['M03.F01.I05'],
    'receiving 阶段：删除 → removeReceipt(id) → onDeleted',
    async () => {
      const onDeleted = jest.fn();
      const service = makeService();
      const screen = await render(
        <ReceiptDetailScreen
          service={service}
          id="r1"
          onEdit={jest.fn()}
          onDeleted={onDeleted}
        />,
      );

      await waitFor(() => {
        expect(screen.getByText('接样单详情')).toBeTruthy();
      });
      await fireEvent.press(screen.getByText('删除'));
      await waitFor(() => {
        expect(service.removeReceipt).toHaveBeenCalledWith('r1');
        expect(onDeleted).toHaveBeenCalledTimes(1);
      });
    },
  );

  it('receiving 阶段：编辑可见可点 → onEdit；非 receiving 阶段动作按钮隐藏（装配面）', async () => {
    const onEdit = jest.fn();
    const service = makeService({getReceipt: jest.fn().mockResolvedValue(makeReceipt())});
    const screen = await render(
      <ReceiptDetailScreen
        service={service}
        id="r1"
        onEdit={onEdit}
        onDeleted={jest.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('编辑')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('编辑'));
    expect(onEdit).toHaveBeenCalledTimes(1);

    const done = makeService({
      getReceipt: jest.fn().mockResolvedValue(makeReceipt({flowStatus: 'completed'})),
    });
    const screen2 = await render(
      <ReceiptDetailScreen
        service={done}
        id="r1"
        onEdit={jest.fn()}
        onDeleted={jest.fn()}
      />,
    );
    await waitFor(() => {
      expect(screen2.getByText('接样单详情')).toBeTruthy();
    });
    expect(screen2.queryByText('编辑')).toBeNull();
    expect(screen2.queryByText('提交')).toBeNull();
    expect(screen2.queryByText('删除')).toBeNull();
  });
});

describe('接样表单屏（T5）', () => {
  fnTest(
    ['M03.F01.I03'],
    '空必填 fail-fast：上屏「<字段名>不能为空」且 createReceipt 零调用',
    async () => {
      const service = makeService();
      const screen = await render(
        <ReceiptFormScreen service={service} onSaved={jest.fn()} />,
      );

      await fireEvent.press(screen.getByText('保存'));
      await waitFor(() => {
        expect(screen.getByText('委托书编号不能为空')).toBeTruthy();
      });
      expect(service.createReceipt).not.toHaveBeenCalled();
    },
  );

  fnTest(
    ['M03.F01.I03'],
    '填齐 7 必填 → 保存 → createReceipt 收到装配 body → onSaved',
    async () => {
      const onSaved = jest.fn();
      const service = makeService();
      const screen = await render(
        <ReceiptFormScreen service={service} onSaved={onSaved} />,
      );

      const fill = async (label: string, value: string): Promise<void> => {
        await fireEvent.changeText(screen.getByPlaceholderText(label), value);
      };
      await fill('所属合同 ID', 'c1');
      await fill('委托书编号', 'WT-2026-0801-01');
      await fill('委托日期', '2026-12-15'); // 日期手填 YYYY-MM-DD
      await fill('报告类别代码', 'CAT-01');
      await fill('送检人', '张三');
      await fill('样品来源', '现场取样');
      await fill('检测类别', '混凝土');
      await fireEvent.press(screen.getByText('保存'));

      await waitFor(() => {
        expect(service.createReceipt).toHaveBeenCalledTimes(1);
      });
      expect(service.createReceipt).toHaveBeenCalledWith({
        contractId: 'c1',
        commissionCode: 'WT-2026-0801-01',
        commissionDate: '2026-12-15',
        categoryCode: 'CAT-01',
        receivedBy: '张三',
        sampleSource: '现场取样',
        testCategory: '混凝土',
      });
      expect(onSaved).toHaveBeenCalledTimes(1);
    },
  );

  fnTest(
    ['M03.F01.I04'],
    '编辑态（targetId）：预填 + 保存 → updateReceipt(id, body) → onSaved',
    async () => {
      const onSaved = jest.fn();
      const service = makeService();
      const screen = await render(
        <ReceiptFormScreen service={service} targetId="r1" onSaved={onSaved} />,
      );

      await waitFor(() => {
        expect(screen.getByDisplayValue('WT-2026-0801-01')).toBeTruthy();
      });
      await fireEvent.changeText(
        screen.getByPlaceholderText('委托书编号'),
        'WT-2026-0801-02',
      );
      await fireEvent.press(screen.getByText('保存'));

      await waitFor(() => {
        expect(service.updateReceipt).toHaveBeenCalledTimes(1);
      });
      expect(service.updateReceipt).toHaveBeenCalledWith('r1', {
        commissionCode: 'WT-2026-0801-02',
      });
      expect(onSaved).toHaveBeenCalledTimes(1);
    },
  );
});

describe('App 接样路由（T5 装配面，不挂 fn-ID）', () => {
  function makeAuthService(): AuthService {
    return {
      login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
      me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
      refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
      switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
      logout: jest.fn().mockResolvedValue(undefined),
    };
  }

  it('登录 → 接样列表入口 → 接样单列表屏（新建接样 可见）', async () => {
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
      expect(screen.getByText('接样列表')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('home-entry-receipts'));
    await waitFor(() => {
      expect(screen.getByText('接样单')).toBeTruthy();
      expect(screen.getByText('新建接样')).toBeTruthy();
    });
    expect(service.listReceipts).toHaveBeenCalledWith({flowStatus: 'receiving'});
  });
});

describe('终审修复波（opus review：详情/表单返回路径 + AC-3 全字段 + 流程动作防重）', () => {
  it('详情屏 tap 返回 → onBack（装配面不挂 fn-ID）', async () => {
    const onBack = jest.fn();
    const service = makeService();
    const screen = await render(
      <ReceiptDetailScreen
        service={service}
        id="r1"
        onEdit={jest.fn()}
        onDeleted={jest.fn()}
        onBack={onBack}
      />,
    );
    await waitFor(() => {
      expect(screen.getByText('接样单详情')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('返回'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('表单屏 tap 返回 → onBack（装配面不挂 fn-ID）', async () => {
    const onBack = jest.fn();
    const service = makeService();
    const screen = await render(
      <ReceiptFormScreen service={service} onSaved={jest.fn()} onBack={onBack} />,
    );
    await fireEvent.press(screen.getByText('返回'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('详情聚合渲染 android ReceiptDetailFields 正典全字段（可空缺席 —）', async () => {
    const service = makeService({
      getReceipt: jest.fn().mockResolvedValue(
        makeReceipt({
          projectName: '一号教学楼',
          clientUnit: '甲方单位',
          buildingUnit: '建设单位A',
          supervisorUnit: '监理单位B',
          constructionUnit: '施工单位C',
          witnessUnit: '见证单位D',
          witness: '赵六',
          inspector: '钱七',
          samplingLocation: '三楼取样间',
          assigneeName: '王五',
          plannedTestDate: '2026-12-20',
          reportCode: 'RP-2026-001',
          result: 'pass',
        }),
      ),
    });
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
    for (const v of [
      '一号教学楼',
      '甲方单位',
      '建设单位A',
      '监理单位B',
      '施工单位C',
      '见证单位D',
      '赵六',
      '钱七',
      '三楼取样间',
      '王五',
      '2026-12-20',
      'RP-2026-001',
      '合格',
    ]) {
      expect(screen.getByText(v)).toBeTruthy();
    }
    // 正典标签行齐全（当前环节 = flowStageLabel(receiving)）
    expect(screen.getByText('当前环节')).toBeTruthy();
    expect(screen.getByText('接样中')).toBeTruthy();
    expect(screen.getByText('合同 ID')).toBeTruthy();
  });

  it('详情屏流程动作防重：actReceiving 未决期间重复 tap 提交 → 单次调用', async () => {
    const service = makeService({
      actReceiving: jest.fn(() => new Promise(() => {})), // 永不落定（pending 指纹）
    });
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
    fireEvent.press(screen.getByText('提交')); // 派发不 await（pending 指纹：onPress 返回 promise，await 永不落定）
    await waitFor(() => {
      expect(service.actReceiving).toHaveBeenCalledTimes(1); // 首按已落（waitFor 的 act 顺带 flush acting=true 再渲染）
    });
    await fireEvent.press(screen.getByText('提交')); // 第二按撞 acting 守卫（新渲染闭包）即刻返回
    expect(service.actReceiving).toHaveBeenCalledTimes(1);
  });
});

describe('App 返回路径接线（终审 Important-1，装配面不挂 fn-ID）', () => {
  function makeAuthService(): AuthService {
    return {
      login: jest.fn().mockResolvedValue({id: 'u1', username: 'alice'}),
      me: jest.fn().mockRejectedValue(new Error('本测试未消费 me')),
      refresh: jest.fn().mockRejectedValue(new Error('本测试未消费 refresh')),
      switchTenant: jest.fn().mockRejectedValue(new Error('本测试未消费 switchTenant')),
      logout: jest.fn().mockResolvedValue(undefined),
    };
  }

  async function loginHome(screen: Awaited<ReturnType<typeof render>>): Promise<void> {
    await waitFor(() => {
      expect(screen.getByPlaceholderText('用户名')).toBeTruthy(); // hydrate 异步，先等登录屏
    });
    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => {
      expect(screen.getByText('接样列表')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('home-entry-receipts'));
    await waitFor(() => {
      expect(screen.getByText('接样单')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('WT-2026-0801-01 · 混凝土'));
    await waitFor(() => {
      expect(screen.getByText('接样单详情')).toBeTruthy();
    });
  }

  it('列表 → 详情 → 返回 回列表', async () => {
    const service = makeService();
    const screen = await render(
      <App
        authService={makeAuthService()}
        backendStore={await makeBackendStore('aspnetcore')}
        receiptService={service}
      />,
    );
    await loginHome(screen);
    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => {
      expect(screen.getByText('新建接样')).toBeTruthy();
    });
  });

  it('详情 → 编辑 → 表单 → 返回 回详情', async () => {
    const service = makeService();
    const screen = await render(
      <App
        authService={makeAuthService()}
        backendStore={await makeBackendStore('aspnetcore')}
        receiptService={service}
      />,
    );
    await loginHome(screen);
    await fireEvent.press(screen.getByText('编辑'));
    await waitFor(() => {
      expect(screen.getByDisplayValue('WT-2026-0801-01')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => {
      expect(screen.getByText('接样单详情')).toBeTruthy();
    });
  });

  it('报告审核 → 详情 → 返回 回队列', async () => {
    const service = makeService();
    const reportService = {
      listReceipts: jest.fn().mockResolvedValue({
        items: [makeReceipt({flowStatus: 'review'})],
        page: 1,
        pageSize: 20,
        total: 1,
      }),
      actReview: jest.fn().mockResolvedValue([]),
      actApprove: jest.fn().mockRejectedValue(new Error('本测试未消费 actApprove')),
    } as unknown as import('../src/features/report-flow/report-flow-service').ReportFlowService;
    const screen = await render(
      <App
        authService={makeAuthService()}
        backendStore={await makeBackendStore('aspnetcore')}
        receiptService={service}
        reportService={reportService}
      />,
    );
    await waitFor(() => {
      expect(screen.getByPlaceholderText('用户名')).toBeTruthy(); // hydrate 异步，先等登录屏
    });
    await fireEvent.changeText(screen.getByPlaceholderText('用户名'), 'alice');
    await fireEvent.changeText(screen.getByPlaceholderText('密码'), 'dev123456');
    await fireEvent.press(screen.getByText('登录'));
    await waitFor(() => {
      expect(screen.getByText('报告审核')).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId('home-entry-review'));
    await waitFor(() => {
      expect(screen.getByText('WT-2026-0801-01 · 混凝土')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('WT-2026-0801-01 · 混凝土'));
    await waitFor(() => {
      expect(screen.getByText('审核通过')).toBeTruthy();
    });
    await fireEvent.press(screen.getByText('返回'));
    await waitFor(() => {
      expect(screen.getByText('未审核')).toBeTruthy(); // 回队列（chips 行可见）
    });
  });
});
