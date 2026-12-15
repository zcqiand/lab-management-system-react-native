/**
 * 接样服务 stub 共享件（T5 起多屏测试复用）：SampleReceipt 夹具 + ReceiptService 全 mock。
 */
import type {ReceiptService} from '../../src/features/receipts/receipt-service';
import type {SampleReceipt, FlowHistoryEntry} from '../../src/api/endpoints/model';

export function makeReceipt(over: Partial<SampleReceipt> = {}): SampleReceipt {
  return {
    id: 'r1',
    tenantId: 't1',
    contractId: 'c1',
    commissionCode: 'WT-2026-0801-01',
    commissionDate: '2026-12-15',
    categoryCode: 'CAT-01',
    receivedBy: '张三',
    sampleSource: '现场取样',
    testCategory: '混凝土',
    flowStatus: 'receiving',
    flowHistory: [],
    createdAt: '2026-12-15T10:00:00Z',
    updatedAt: '2026-12-15T10:00:00Z',
    ...over,
  };
}

export function makeHistory(): FlowHistoryEntry[] {
  return [
    {
      action: 'submit',
      from: 'receiving',
      to: 'task_assignment',
      operator: '张三',
      at: '2026-12-15T11:00:00Z',
    },
    {
      action: 'return',
      from: 'task_assignment',
      to: 'receiving',
      operator: '李四',
      at: '2026-12-15T12:00:00Z',
      reason: '信息不全',
    },
  ];
}

export function makeReceiptService(over: Partial<ReceiptService> = {}): ReceiptService {
  return {
    listReceipts: jest
      .fn()
      .mockResolvedValue({items: [makeReceipt()], page: 1, pageSize: 20, total: 1}),
    getReceipt: jest.fn().mockResolvedValue(makeReceipt()),
    createReceipt: jest.fn().mockResolvedValue(makeReceipt()),
    updateReceipt: jest.fn().mockResolvedValue(makeReceipt()),
    removeReceipt: jest.fn().mockResolvedValue(undefined),
    getReceiptHistory: jest.fn().mockResolvedValue(makeHistory()),
    actReceiving: jest.fn().mockResolvedValue([]),
    assignTask: jest.fn().mockResolvedValue(makeReceipt()),
    actAssigning: jest.fn().mockResolvedValue([]),
    ...over,
  };
}
