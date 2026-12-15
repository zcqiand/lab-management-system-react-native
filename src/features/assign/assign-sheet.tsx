/**
 * 安排弹层（T6，android AssignTaskScreen / swift AssignTaskView sheet 同构）。
 * 手填 检测负责人姓名 + 计划检测日期，预填自 receipt；保存安排/取消安排双动作走
 * 同一条保存路（取消安排 = 清空两字段，android doSave("","") 同构）；
 * 提交 → actAssigning({ids:[id], action:'submit'})。
 * 锚文本（Maestro T8 依赖）：安排检测 / 保存安排 / 保存中… / 取消安排 / 提交 / 返回。
 */
import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import type {ReceiptService} from '../receipts/receipt-service';
import type {SampleReceipt} from '../../api/endpoints/model';

interface AssignSheetProps {
  service: ReceiptService;
  receipt: SampleReceipt;
  onSave: () => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function AssignSheet({
  service,
  receipt,
  onSave,
  onCancel,
  onSubmit,
}: AssignSheetProps): React.JSX.Element {
  const [name, setName] = useState(receipt.assigneeName ?? '');
  const [date, setDate] = useState(receipt.plannedTestDate ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 双动作同一条保存路（android doSave 同构）：取消安排 = 清空两字段
  const doSave = async (assigneeName: string, plannedTestDate: string): Promise<void> => {
    if (saving) {
      return; // 防重
    }
    setSaving(true);
    try {
      await service.assignTask(receipt.id, {assigneeName, plannedTestDate});
      onSave();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (): Promise<void> => {
    if (saving) {
      return;
    }
    setSaving(true);
    try {
      await service.actAssigning({ids: [receipt.id], action: 'submit'});
      onSubmit();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="none">
      <View style={styles.overlay}>
        <View style={styles.box}>
          <Text style={styles.title}>安排检测</Text>
          <Text style={styles.receiptCode}>{receipt.commissionCode}</Text>

          <TextInput
            style={styles.input}
            placeholder="检测负责人姓名"
            value={name}
            editable={!saving}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="计划检测日期"
            value={date}
            editable={!saving}
            onChangeText={setDate}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.buttonRow}>
            <Pressable
              style={styles.primaryButton}
              disabled={saving}
              onPress={() => doSave(name, date)}>
              <Text style={styles.buttonText}>{saving ? '保存中…' : '保存安排'}</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              disabled={saving}
              onPress={() => doSave('', '')}>
              <Text style={styles.buttonText}>取消安排</Text>
            </Pressable>
          </View>
          <View style={styles.buttonRow}>
            <Pressable style={styles.ghostButton} disabled={saving} onPress={onCancel}>
              <Text style={styles.ghostText}>返回</Text>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              disabled={saving}
              onPress={handleSubmit}>
              <Text style={styles.buttonText}>提交</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  // 弹层正典 = android AssignmentScreens：fillMaxWidth + 24dp——箱体通栏拉伸，
  // 禁钉宽 300dp（T8 用户实测「界面没有铺全」同族走样）。
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'stretch',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  box: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  receiptCode: {
    marginTop: 4,
    marginBottom: 12,
    fontSize: 14,
    color: '#6b7280',
  },
  input: {
    backgroundColor: '#f5f6f8',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  error: {
    color: '#dc2626',
    fontSize: 12,
    marginBottom: 6,
  },
  buttonRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#0891b2',
    borderRadius: 4,
    paddingVertical: 10,
    alignItems: 'center',
    marginRight: 8,
  },
  ghostButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    marginRight: 8,
  },
  ghostText: {
    color: '#6b7280',
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '500',
  },
});
