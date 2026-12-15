/**
 * 接样列表屏（T5，android ReceiptListScreens.kt 同构）。
 * pin 接样中环节（flowStatus: 'receiving'——接样工作面只看本阶段单据）；
 * 行 = 委托编号 · 检测类别 + 环节标签后缀；顶栏「新建接样」入口（android FAB 语义）。
 * 锚文本（Maestro T8 依赖）：接样单 / 新建接样 / 加载中…。
 * 装配面不挂 fn-ID；业务行为由 tests/receipts-screens.test.tsx fnTest 覆盖。
 */
import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {ReceiptService} from './receipt-service';
import {flowStageLabel} from '../shared/flow-status';

interface ReceiptsListScreenProps {
  service: ReceiptService;
  /** 返回工作台（android ReceiptsListHeader 返回按钮同构，Maestro T8 回环依赖） */
  onBack: () => void;
  onOpenDetail: (id: string) => void;
  onNew: () => void;
}

export function ReceiptsListScreen({
  service,
  onBack,
  onOpenDetail,
  onNew,
}: ReceiptsListScreenProps): React.JSX.Element {
  const [items, setItems] = useState<
    Awaited<ReturnType<ReceiptService['listReceipts']>>['items'] | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        const envelope = await service.listReceipts({flowStatus: 'receiving'});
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
  }, [service]);

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backButton} onPress={onBack} testID="back-button">
          <Text style={styles.backText}>返回</Text>
        </Pressable>
        <Text style={styles.title}>接样单</Text>
        <Pressable style={styles.newButton} onPress={onNew}>
          <Text style={styles.newButtonText}>新建接样</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {!error && items === null ? <Text>加载中…</Text> : null}
      {items !== null && items.length === 0 ? <Text>暂无接样单</Text> : null}
      {items?.map(r => (
        <Pressable
          key={r.id}
          style={styles.row}
          testID={`receipt-row-${r.id}`}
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
    justifyContent: 'space-between',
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
  newButton: {
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  newButtonText: {
    color: '#ffffff',
    fontWeight: '500',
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
