/**
 * 流程环节中文标签（T5，android ReceiptFlow.kt flowStageLabel 同构）。
 * 8 阶段状态机标签 + 接样阶段判定（详情屏可编辑/删除门）。
 */
import type {FlowStatus} from '../../api/endpoints/model';

const FLOW_STAGE_LABELS: Readonly<Record<FlowStatus, string>> = {
  receiving: '接样中',
  task_assignment: '分配中',
  data_entry: '录入中',
  review: '审核中',
  approval: '批准中',
  issuance: '发放中',
  archived: '归档中',
  completed: '已归档',
};

export function flowStageLabel(s: FlowStatus): string {
  return FLOW_STAGE_LABELS[s];
}

export function isReceivingStage(s: FlowStatus): boolean {
  return s === 'receiving';
}
