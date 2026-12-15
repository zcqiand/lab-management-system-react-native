/**
 * 批量操作条 + 理由弹窗（android ReceiptsActSection + ReceiptsActBar +
 * BatchActReasonDialog 转录，REQ-2026-045 挂账批 A；接样列表/分配队列换 act 缝复用，
 * android 同款「分配队列复用 M03.F02.I05 换 act 缝即用」）。
 * 语义正典（android ReceiptListScreens.kt ReceiptsActSection）：逐动作按钮，
 * needsReason 先弹确认弹窗再一次全量选区 perform；逐单业务失败拼接红字不 throw 不吞
 * （`${id}：${message ?? '操作失败'}` join '；'）；API 成功即回填+清选区（部分失败不例外）；
 * 异常不回填不清选区只上红字（onFailure 同构）；dialog 收口即清挂起态（成功失败都收）。
 * 锚文本：已选 N 单 / 提交 / 提交中… / 退回 / 退回中… / 确认退回 / 动作：… / 单数：N /
 * 退回理由 / 执行中… / 确认 / 取消。
 */
import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {FlowAction, FlowActionResult} from '../../api/endpoints/model';
import type {FlowActionInput} from '../receipts/receipt-view';

/** 动作规格（android BatchAction(action, label, needsReason) 同构）。 */
export interface BatchActionSpec {
  action: FlowAction;
  label: string;
  needsReason: boolean;
}

interface BatchActSectionProps {
  actions: ReadonlyArray<BatchActionSpec>;
  selectedIds: ReadonlyArray<string>;
  /** 动作缝（android flowVm.perform 同位：接样=actReceiving，队列=actAssigning） */
  act: (input: FlowActionInput) => Promise<FlowActionResult[]>;
  /** 成功回填（android listVm.apply + selected.clear 同位：清单重查 + 选区清） */
  onApplied: () => void;
}

export function BatchActSection({
  actions,
  selectedIds,
  act,
  onApplied,
}: BatchActSectionProps): React.JSX.Element {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // needsReason 按钮挂起的动作；dialog 确认/关闭即清（android reasonAction 同构）
  const [reasonAction, setReasonAction] = useState<BatchActionSpec | null>(null);
  const [reason, setReason] = useState('');

  // android runAct 同构：busy 罩全程 → 成功回填+清选区+失败拼接红字；异常只上红字
  const runAct = async (
    spec: BatchActionSpec,
    reasonValue: string | undefined,
    onDone: () => void,
  ): Promise<void> => {
    if (busy || selectedIds.length === 0) {
      return; // 空选/未决防重（RNTL 不查 disabled——handler 自身守卫兜底）
    }
    setBusy(true);
    let failure: string | null = null;
    let results: FlowActionResult[] | null = null;
    try {
      const input: FlowActionInput = {ids: [...selectedIds], action: spec.action};
      if (spec.needsReason) {
        input.reason = reasonValue;
      }
      results = await act(input);
    } catch (e) {
      failure = e instanceof Error ? e.message : '操作失败';
    }
    setBusy(false);
    onDone(); // dialog 收口即清挂起态（android 同构：成功失败都收）
    if (results !== null) {
      const failures = results.filter(r => !r.ok);
      setError(
        failures.map(f => `${f.id}：${f.message ?? '操作失败'}`).join('；') || null,
      );
      onApplied(); // API 成功即回填 + 选区清（部分失败不例外，android 同构）
    } else {
      setError(failure ?? '操作失败');
    }
  };

  return (
    <View style={styles.section}>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.bar}>
        <Text style={styles.count}>{`已选 ${selectedIds.length} 单`}</Text>
        {actions.map(spec => (
          <Pressable
            key={spec.action}
            style={[
              styles.actButton,
              (busy || selectedIds.length === 0) && styles.actDisabled,
            ]}
            disabled={busy || selectedIds.length === 0}
            testID={`batch-act-${spec.action}`}
            onPress={() => {
              if (spec.needsReason) {
                setReason('');
                setReasonAction(spec);
              } else {
                void runAct(spec, undefined, () => undefined);
              }
            }}>
            <Text style={styles.actText}>{busy ? `${spec.label}中…` : spec.label}</Text>
          </Pressable>
        ))}
      </View>

      {reasonAction ? (
        <Modal transparent animationType="fade" onRequestClose={() => undefined}>
          <View style={styles.overlay}>
            <View style={styles.dialog}>
              <Text style={styles.dialogTitle}>{`确认${reasonAction.label}`}</Text>
              <Text>{`动作：${reasonAction.label}`}</Text>
              <Text>{`单数：${selectedIds.length}`}</Text>
              <TextInput
                style={styles.reasonInput}
                placeholder="退回理由"
                value={reason}
                editable={!busy}
                onChangeText={setReason}
              />
              {busy ? <Text style={styles.busy}>执行中…</Text> : null}
              <View style={styles.dialogButtons}>
                <Pressable
                  style={[styles.actButton, busy && styles.actDisabled]}
                  disabled={busy}
                  testID="batch-confirm"
                  onPress={() => {
                    if (busy) {
                      return;
                    }
                    const spec = reasonAction;
                    void runAct(spec, reason.trim(), () => {
                      setReasonAction(null);
                      setReason('');
                    });
                  }}>
                  <Text style={styles.actText}>确认</Text>
                </Pressable>
                <Pressable
                  style={[styles.cancelButton, busy && styles.actDisabled]}
                  disabled={busy}
                  testID="batch-cancel"
                  onPress={() => {
                    setReasonAction(null);
                    setReason('');
                  }}>
                  <Text style={styles.cancelText}>取消</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 8,
  },
  error: {
    color: '#dc2626',
    marginBottom: 4,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  count: {
    flex: 1,
    fontSize: 14,
  },
  actButton: {
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginLeft: 8,
  },
  actDisabled: {
    opacity: 0.5,
  },
  actText: {
    color: '#ffffff',
    fontWeight: '500',
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
    alignSelf: 'stretch',
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  reasonInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 8,
  },
  busy: {
    marginTop: 8,
    fontSize: 12,
    color: '#6b7280',
  },
  dialogButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  cancelText: {
    color: '#6b7280',
  },
});
