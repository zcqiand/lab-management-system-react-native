/**
 * 报告队列屏（T7，android ReportPhase.kt 单组件四 wrapper 同构；F07/F08 已废弃只留两 phase）。
 * pin 阶段流程态（review/approval）；过滤 chips 三态（全部/未X/已X，全部=不传 filter，
 * not_yet/submitted——android ReceiptFilter.queryValue 同构）；行 = 委托编号 · 检测类别 +
 * 环节标签；行 tap → onOpenDetail(id)。
 * 锚文本（Maestro T8 依赖）：报告审核 / 报告批准 / 未审核 / 已审核 / 未批准 / 已批准 /
 * 全部 / 加载中…。
 */
import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {ReportFlowService} from './report-flow-service';
import type {ReceiptService} from '../receipts/receipt-service';
import {flowStageLabel} from '../shared/flow-status';

export type ReportPhaseKey = 'review' | 'approval';

interface ReportQueueScreenProps {
  service: ReportFlowService & Pick<ReceiptService, 'listReceipts'>;
  phase: ReportPhaseKey;
  onOpenDetail: (id: string) => void;
  /** 返回工作台（android AssignQueueHeader 返回按钮同构） */
  onBack: () => void;
}

/** 阶段元数据（android ReportPhase phaseTitle/submitLabel/filterLabels 同值转录）。 */
const PHASE_META: Readonly<
  Record<
    ReportPhaseKey,
    {
      title: string;
      labels: {all: string; notYet: string; submitted: string};
    }
  >
> = {
  review: {
    title: '报告审核',
    labels: {all: '全部', notYet: '未审核', submitted: '已审核'},
  },
  approval: {
    title: '报告批准',
    labels: {all: '全部', notYet: '未批准', submitted: '已批准'},
  },
};

type ReportFilter = 'all' | 'not_yet' | 'submitted';

export function ReportQueueScreen({
  service,
  phase,
  onOpenDetail,
  onBack,
}: ReportQueueScreenProps): React.JSX.Element {
  const meta = PHASE_META[phase];
  const [filter, setFilter] = useState<ReportFilter>('all');
  const [items, setItems] = useState<
    Awaited<ReturnType<ReceiptService['listReceipts']>>['items'] | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        // 全部=不传 filter（android ReceiptFilter.All.queryValue=null 同构）
        const params =
          filter === 'all' ? {flowStatus: phase} : {flowStatus: phase, filter};
        const envelope = await service.listReceipts(params);
        if (alive) {
          setItems(envelope.items);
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
  }, [service, phase, filter]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={onBack} testID="back-button">
          <Text style={styles.backText}>返回</Text>
        </Pressable>
        <Text style={styles.title}>{meta.title}</Text>
      </View>

      {/* 三态过滤 chips = L5 UI 入口锚（// @entry M03.F05.I04 // @entry M03.F06.I04） */}
      <View style={styles.chipRow}>
        {(
          [
            ['all', meta.labels.all],
            ['not_yet', meta.labels.notYet],
            ['submitted', meta.labels.submitted],
          ] as ReadonlyArray<[ReportFilter, string]>
        ).map(([key, label]) => (
          <Pressable
            key={key}
            testID={`report-chip-${key}`}
            style={[styles.chip, filter === key && styles.chipActive]}
            onPress={() => setFilter(key)}>
            <Text style={filter === key ? styles.chipTextActive : styles.chipText}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && items === null ? <Text>加载中…</Text> : null}
      {items !== null && items.length === 0 ? <Text>暂无单据</Text> : null}
      {items?.map(r => (
        <Pressable
          key={r.id}
          style={styles.row}
          testID={`report-row-${r.id}`}
          onPress={() => onOpenDetail(r.id)}>
          <Text style={styles.rowMain}>{`${r.commissionCode} · ${r.testCategory}`}</Text>
          <Text style={styles.rowStage}>{flowStageLabel(r.flowStatus)}</Text>
        </Pressable>
      ))}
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
  },
  chipRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 6,
    backgroundColor: '#ffffff',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#2563eb',
  },
  chipText: {
    fontSize: 13,
    color: '#374151',
  },
  chipTextActive: {
    fontSize: 13,
    color: '#ffffff',
  },
  error: {
    color: '#dc2626',
    marginBottom: 8,
  },
  row: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 14,
    marginBottom: 8,
  },
  rowMain: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowStage: {
    marginTop: 4,
    fontSize: 12,
    color: '#6b7280',
  },
});
