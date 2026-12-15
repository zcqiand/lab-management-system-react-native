/**
 * 任务分配队列屏（T6，android AssignmentScreens.kt AssignQueueScreen 同构）。
 * pin 分配中环节（flowStatus: 'task_assignment'）；行 = 委托编号 + 行尾
 * (assigneeName · plannedTestDate | 未安排) · 环节标签（android AssignItemsList 同构）；
 * 勾选框仅 task_assignment 行可选（pin 队列防御规则保留，android selectable 同款）；
 * 行 tap → onOpenDetail(receipt) 进安排弹层；
 * 批量操作条双按钮组（android AssignQueueActSection 转录：提交无理由 + 退回带理由）
 * 挂 actAssigning 缝（android「换 act 缝即用」同款）。
 * 锚文本（Maestro T8 依赖）：任务分配 / 未安排 · 分配中 / 加载中… / 已选 N 单 / 提交 / 退回。
 */
import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {ReceiptService} from '../receipts/receipt-service';
import {BatchActSection} from '../shared/batch-act-section';
import type {SampleReceipt} from '../../api/endpoints/model';
import {FlowAction} from '../../api/endpoints/model';
import {flowStageLabel} from '../shared/flow-status';

interface AssignQueueScreenProps {
  service: ReceiptService;
  /** 返回工作台（android AssignQueueHeader 返回按钮同构，Maestro T8 回环依赖） */
  onBack: () => void;
  onOpenDetail: (receipt: SampleReceipt) => void;
}

/** 行尾安排信息（android 同构：姓名 · 计划日期 | 未安排，后接环节标签）。 */
function assignTail(r: SampleReceipt): string {
  const arranged =
    r.assigneeName != null
      ? `${r.assigneeName} · ${r.plannedTestDate ?? '日期未定'}`
      : '未安排';
  return `${arranged} · ${flowStageLabel(r.flowStatus)}`;
}

export function AssignQueueScreen({
  service,
  onBack,
  onOpenDetail,
}: AssignQueueScreenProps): React.JSX.Element {
  const [items, setItems] = useState<SampleReceipt[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  /** 动作成功后重查（android listVm.apply 语义取 RN 既有回读形状） */
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const envelope = await service.listReceipts({flowStatus: 'task_assignment'});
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
  }, [service, reload]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={onBack} testID="back-button">
          <Text style={styles.backText}>返回</Text>
        </Pressable>
        <Text style={styles.title}>任务分配</Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && items === null ? <Text>加载中…</Text> : null}
      {items !== null && items.length === 0 ? <Text>暂无待分配接样单</Text> : null}
      {items !== null ? (
        <BatchActSection
          actions={[
            {action: FlowAction.submit, label: '提交', needsReason: false},
            {action: FlowAction.return, label: '退回', needsReason: true},
          ]}
          selectedIds={[...selected]}
          act={input => service.actAssigning(input)}
          onApplied={() => {
            setSelected(new Set()); // API 成功即清选区（部分失败不例外，android 同构）
            setReload(n => n + 1); // 清单重查
          }}
        />
      ) : null}
      {items?.map(r => {
        const selectable = r.flowStatus === 'task_assignment'; // pin 队列恒真，防御保留
        const checked = selected.has(r.id);
        return (
          <View key={r.id} style={styles.row}>
            <Pressable
              testID={`assign-check-${r.id}`}
              style={[styles.checkbox, !selectable && styles.checkboxDisabled]}
              disabled={!selectable}
              onPress={() => {
                if (!selectable) {
                  return;
                }
                setSelected(prev => {
                  const next = new Set(prev);
                  if (next.has(r.id)) {
                    next.delete(r.id);
                  } else {
                    next.add(r.id);
                  }
                  return next;
                });
              }}>
              <Text style={styles.checkboxText}>{checked ? '☑' : '☐'}</Text>
            </Pressable>
            <Pressable style={styles.rowBody} onPress={() => onOpenDetail(r)}>
              <Text style={styles.rowCode}>{r.commissionCode}</Text>
              <Text style={styles.rowTail}>{assignTail(r)}</Text>
            </Pressable>
          </View>
        );
      })}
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
    marginBottom: 12,
  },
  error: {
    color: '#dc2626',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  checkbox: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDisabled: {
    opacity: 0.4,
  },
  checkboxText: {
    fontSize: 18,
  },
  rowBody: {
    flex: 1,
    marginLeft: 4,
  },
  rowCode: {
    fontSize: 15,
    fontWeight: '500',
  },
  rowTail: {
    marginTop: 4,
    fontSize: 12,
    color: '#6b7280',
  },
});
