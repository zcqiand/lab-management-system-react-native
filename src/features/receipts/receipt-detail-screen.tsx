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
import type {FlowAction, ReceiptResult} from '../../api/endpoints/model';
import {flowStageLabel, isReceivingStage} from '../shared/flow-status';
import {dictVerdict} from '../../i18n/dict-verdict';
import {useI18n} from '../../i18n/provider';

interface ReceiptDetailScreenProps {
  service: ReceiptService;
  id: string;
  /** 返回路径（终审 Important-1）：给定即渲染顶栏 返回（详情/表单不再只靠破坏性动作退出） */
  onBack?: () => void;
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

/** 检测结果标签（android resultLabel 同构：pass→verdict.pass / fail→verdict.fail，
 * refdata-i18n Task 12 经 dictVerdict 六语化；缺席 —）。 */
function resultLabel(result: ReceiptResult | undefined, locale: string): string {
  if (result === undefined || result === null) {
    return '—';
  }
  const label = dictVerdict(result, locale);
  return label === '' ? '—' : label;
}

export function ReceiptDetailScreen({
  service,
  id,
  onBack,
  onEdit,
  onDeleted,
  reportAction,
}: ReceiptDetailScreenProps): React.JSX.Element {
  const {locale} = useI18n();
  const [aggregate, setAggregate] = useState<{
    receipt: Receipt;
    history: History;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [acting, setActing] = useState(false); // 流程动作防重（终审 Important-5）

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
    if (acting) {
      return; // 防重：动作未决期间重复 tap 不重复 POST（状态机双推进指纹）
    }
    setActing(true);
    try {
      await service.actReceiving({ids: [id], action});
      const agg = await getDetailAggregate(service, id); // 动作后回读（状态机已推进）
      setAggregate(agg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setActing(false);
    }
  };

  // 报告流动作面（T7）：三动作统一走注入的 act（actReview/actApprove），动作后回读
  const handleReportAct = async (action: FlowAction): Promise<void> => {
    if (!reportAction || acting) {
      return; // 防重同款
    }
    setActing(true);
    try {
      await reportAction.act({ids: [id], action});
      const agg = await getDetailAggregate(service, id);
      setAggregate(agg);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setActing(false);
    }
  };

  const canEdit = aggregate !== null && isReceivingStage(aggregate.receipt.flowStatus);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable style={styles.backButton} onPress={onBack} testID="back-button">
            <Text style={styles.backText}>返回</Text>
          </Pressable>
        ) : null}
        <Text style={styles.title}>接样单详情</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && aggregate === null ? <Text>加载中…</Text> : null}

      {aggregate !== null ? (
        <>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>接样信息</Text>
            {/* 正典=android ReceiptDetailFields 21 行（ReceiptScreens.kt:1078-1098）逐行同序 */}
            <DetailRow label="委托编号" value={aggregate.receipt.commissionCode} />
            <DetailRow label="委托日期" value={aggregate.receipt.commissionDate} />
            <DetailRow label="工程名称" value={aggregate.receipt.projectName} />
            <DetailRow label="委托单位" value={aggregate.receipt.clientUnit} />
            <DetailRow label="建设单位" value={aggregate.receipt.buildingUnit} />
            <DetailRow label="监理单位" value={aggregate.receipt.supervisorUnit} />
            <DetailRow label="施工单位" value={aggregate.receipt.constructionUnit} />
            <DetailRow label="见证单位" value={aggregate.receipt.witnessUnit} />
            <DetailRow label="见证人" value={aggregate.receipt.witness} />
            <DetailRow label="送检人" value={aggregate.receipt.inspector} />
            <DetailRow label="取样地点" value={aggregate.receipt.samplingLocation} />
            <DetailRow label="报告类别" value={aggregate.receipt.categoryCode} />
            <DetailRow label="样品来源" value={aggregate.receipt.sampleSource} />
            <DetailRow label="检测性质" value={aggregate.receipt.testCategory} />
            <DetailRow label="合同 ID" value={aggregate.receipt.contractId} />
            <DetailRow
              label="当前环节"
              value={flowStageLabel(aggregate.receipt.flowStatus)}
            />
            <DetailRow
              label="检测结果"
              value={resultLabel(aggregate.receipt.result, locale)}
            />
            <DetailRow label="检测负责人" value={aggregate.receipt.assigneeName} />
            <DetailRow label="计划检测日期" value={aggregate.receipt.plannedTestDate} />
            <DetailRow label="报告编号" value={aggregate.receipt.reportCode} />
            <DetailRow label="报告日期" value={aggregate.receipt.reportDate} />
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backButton: {
    marginRight: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  backText: {
    color: '#6b7280',
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 0,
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
