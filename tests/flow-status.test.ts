/**
 * 流程环节中文标签映射（T5，android ReceiptFlow.kt flowStageLabel 同构）。
 * 纯函数面——映射本身不挂 fn-ID（业务可观察行为归消费它的列表/详情渲染用例）。
 */
import {describe, expect, it} from '@jest/globals';
import {flowStageLabel, isReceivingStage} from '../src/features/shared/flow-status';

describe('流程环节中文标签（T5）', () => {
  it('8 环节逐一映射（android ReceiptFlow 同值）', () => {
    expect(flowStageLabel('receiving')).toBe('接样中');
    expect(flowStageLabel('task_assignment')).toBe('分配中');
    expect(flowStageLabel('data_entry')).toBe('录入中');
    expect(flowStageLabel('review')).toBe('审核中');
    expect(flowStageLabel('approval')).toBe('批准中');
    expect(flowStageLabel('issuance')).toBe('发放中');
    expect(flowStageLabel('archived')).toBe('归档中');
    expect(flowStageLabel('completed')).toBe('已归档');
  });

  it('isReceivingStage：仅 receiving 为真（详情屏可编辑/删除门）', () => {
    expect(isReceivingStage('receiving')).toBe(true);
    expect(isReceivingStage('task_assignment')).toBe(false);
    expect(isReceivingStage('data_entry')).toBe(false);
    expect(isReceivingStage('completed')).toBe(false);
  });
});
