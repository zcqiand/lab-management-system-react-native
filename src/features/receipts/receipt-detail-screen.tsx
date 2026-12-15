/**
 * 接样详情屏（T5，android ReceiptScreens.kt 接样单详情同构）。
 * 聚合 getReceipt + getReceiptHistory 两路渲染全字段 + 流程历史；
 * receiving 阶段可编辑/删除/提交/退回（actReceiving submit/return），
 * 非 receiving 阶段动作按钮隐藏。
 * 锚文本（Maestro T8 依赖）：接样单详情 / 接样信息 / 流程历史 / 编辑 / 删除 /
 * 删除中… / 提交 / 退回 / 加载中… / 返回。
 */
import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {ReceiptService} from './receipt-service';
import type {FlowActionInput} from './receipt-view';
import type {FlowAction} from '../../api/endpoints/model';
import {isReceivingStage} from '../shared/flow-status';

interface ReceiptDetailScreenProps {
  service: ReceiptService;
  id: string;
  onEdit: () => void;
  onDeleted: () => void;
  /** 报告流详情动作面（T7）：submitLabel=审核通过/批准，act=actReview/actApprove；
   * 给定即渲染 提交label/退回/撤回 三按钮（三动作统一端点）。 */
  reportAction?: {
    submitLabel: string;
    act: (input: FlowActionInput) => Promise<unknown>;
  };
}

type Receipt = Awaited<ReturnType<ReceiptService['getReceipt']>>;
type History = Awaited<ReturnType<ReceiptService['getReceiptHistory']>>;

/** 详情聚合（getReceipt + getReceiptHistory 并行）。 */
export async function getDetailAggregate(
  service: ReceiptService,
  id: string,
): Promise<{receipt: Receipt; history: History}> {
  const [receipt, history] = await Promise.all([
    service.getReceipt(id),
    service.getReceiptHistory(id),
  ]);
  return {receipt, history};
}

/** 接样信息全字段行（android DetailRow 同构：label + 值，空值 —）。 */
function DetailRow({label, value}: {label: string; value?: string}): React.JSX.Element {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value && value.trim() ? value : '—'}</Text>
    </View>
  );
}

export function ReceiptDetailScreen({
  service,
  id,
  onEdit,
  onDeleted,
  reportAction,
}: ReceiptDetailScreenProps): React.JSX.Element {
  const [aggregate, setAggregate] = useState<{
    receipt: Receipt;
    history: History;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const agg = await getDetailAggregate(service, id);
        if (alive) {
          setAggregate(agg);
        }
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : String(e));
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [service, id]);

  const handleDelete = async (): Promise<void> => {
    if (deleting) {
      return; // 防重
    }
    setDeleting(true);
    try {
      await service.removeReceipt(id);
      onDeleted();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setDeleting(false);
    }
  };

  const handleAct = async (action: 'submit' | 'return'): Promise<void> => {
    try {
      await service.actReceiving({ids: [id], action});
      const agg = await getDetailAggregate(service, id); // 动作后回读（状态机已推进）
      setAggregate(agg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  // 报告流动作面（T7）：三动作统一走注入的 act（actReview/actApprove），动作后回读
  const handleReportAct = async (action: FlowAction): Promise<void> => {
    if (!reportAction) {
      return;
    }
    try {
      await reportAction.act({ids: [id], action});
      const agg = await getDetailAggregate(service, id);
      setAggregate(agg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  const canEdit = aggregate !== null && isReceivingStage(aggregate.receipt.flowStatus);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>接样单详情</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && aggregate === null ? <Text>加载中…</Text> : null}

      {aggregate !== null ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>接样信息</Text>
            <DetailRow label="委托编号" value={aggregate.receipt.commissionCode} />
            <DetailRow label="委托日期" value={aggregate.receipt.commissionDate} />
            <DetailRow label="检测类别" value={aggregate.receipt.testCategory} />
            <DetailRow label="样品来源" value={aggregate.receipt.sampleSource} />
            <DetailRow label="接样人" value={aggregate.receipt.receivedBy} />
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>流程历史</Text>
            {aggregate.history.map((h, i) => (
              <Text key={i} style={styles.historyRow}>
                {`${h.at} · ${h.operator}`}
              </Text>
            ))}
            {aggregate.history.length === 0 ? (
              <Text style={styles.historyRow}>暂无流程历史</Text>
            ) : null}
          </View>

          {reportAction ? (
            <View style={styles.actionBar}>
              <Pressable
                style={styles.actButton}
                onPress={() => handleReportAct('submit')}>
                <Text style={styles.actButtonText}>{reportAction.submitLabel}</Text>
              </Pressable>
              <Pressable
                style={styles.editButton}
                onPress={() => handleReportAct('return')}>
                <Text style={styles.actButtonText}>退回</Text>
              </Pressable>
              <Pressable
                style={styles.deleteButton}
                onPress={() => handleReportAct('withdraw')}>
                <Text style={styles.actButtonText}>撤回</Text>
              </Pressable>
            </View>
          ) : null}

          {!reportAction && canEdit ? (
            <>
              <View style={styles.actionBar}>
                <Pressable style={styles.actButton} onPress={() => handleAct('submit')}>
                  <Text style={styles.actButtonText}>提交</Text>
                </Pressable>
                <Pressable style={styles.actButton} onPress={() => handleAct('return')}>
                  <Text style={styles.actButtonText}>退回</Text>
                </Pressable>
              </View>
              <View style={styles.actionBar}>
                <Pressable style={styles.editButton} onPress={onEdit}>
                  <Text style={styles.actButtonText}>编辑</Text>
                </Pressable>
                <Pressable
                  style={styles.deleteButton}
                  onPress={handleDelete}
                  disabled={deleting}>
                  <Text style={styles.actButtonText}>
                    {deleting ? '删除中…' : '删除'}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f5f6f8',
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
  },
  error: {
    color: '#dc2626',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  detailLabel: {
    width: 88,
    fontSize: 13,
    color: '#6b7280',
  },
  detailValue: {
    flex: 1,
    fontSize: 13,
  },
  historyRow: {
    fontSize: 12,
    color: '#6b7280',
    paddingVertical: 2,
  },
  actionBar: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  actButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#0891b2',
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#dc2626',
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: 'center',
  },
  actButtonText: {
    color: '#ffffff',
    fontWeight: '500',
  },
});
