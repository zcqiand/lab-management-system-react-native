/**
 * 接样表单屏（T5，android ReceiptScreens.kt 新建接样单/编辑接样单同构）。
 * 新建（targetId 缺省）→ createReceipt 全 7 必填装配；编辑（targetId 给定）→
 * getReceipt 预填 + 保存只装配改动字段（PATCH 语义，updateReceipt）。
 * 空必填 fail-fast：上屏「<字段名>不能为空」不提交（login-form 同款）；
 * 日期手填 YYYY-MM-DD。
 * 锚文本（Maestro T8 依赖）：保存 / 保存中… / 加载中…。
 */
import React, {useEffect, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import type {ReceiptService} from './receipt-service';

interface ReceiptFormScreenProps {
  service: ReceiptService;
  /** 编辑态：接样单 ID（给定即编辑，缺省新建） */
  targetId?: string;
  /** 返回路径（终审 Important-1）：给定即渲染顶栏 返回 */
  onBack?: () => void;
  onSaved: () => void;
}

/** 7 必填字段面（CreateSampleReceiptRequest 必填项，android 表单标签同构）。 */
const REQUIRED_FIELDS: ReadonlyArray<{
  key:
    | 'contractId'
    | 'commissionCode'
    | 'commissionDate'
    | 'categoryCode'
    | 'receivedBy'
    | 'sampleSource'
    | 'testCategory';
  label: string;
}> = [
  {key: 'contractId', label: '所属合同 ID'},
  {key: 'commissionCode', label: '委托书编号'},
  {key: 'commissionDate', label: '委托日期'},
  {key: 'categoryCode', label: '报告类别代码'},
  {key: 'receivedBy', label: '送检人'},
  {key: 'sampleSource', label: '样品来源'},
  {key: 'testCategory', label: '检测类别'},
];

type FormValues = Record<(typeof REQUIRED_FIELDS)[number]['key'], string>;

const EMPTY_FORM: FormValues = {
  contractId: '',
  commissionCode: '',
  commissionDate: '',
  categoryCode: '',
  receivedBy: '',
  sampleSource: '',
  testCategory: '',
};

export function ReceiptFormScreen({
  service,
  targetId,
  onBack,
  onSaved,
}: ReceiptFormScreenProps): React.JSX.Element {
  const [values, setValues] = useState<FormValues>(EMPTY_FORM);
  const [original, setOriginal] = useState<FormValues | null>(null); // 编辑态基线（PATCH 差量）
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(targetId !== undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (targetId === undefined) {
      return;
    }
    let alive = true;

    (async () => {
      try {
        const receipt = await service.getReceipt(targetId);
        if (!alive) {
          return;
        }
        const prefilled: FormValues = {
          contractId: receipt.contractId,
          commissionCode: receipt.commissionCode,
          commissionDate: receipt.commissionDate,
          categoryCode: receipt.categoryCode,
          receivedBy: receipt.receivedBy,
          sampleSource: receipt.sampleSource,
          testCategory: receipt.testCategory,
        };
        setValues(prefilled);
        setOriginal(prefilled);
        setLoading(false);
      } catch (e) {
        if (alive) {
          setError(e instanceof Error ? e.message : String(e));
          setLoading(false);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, [service, targetId]);

  const handleSave = async (): Promise<void> => {
    if (saving) {
      return; // 防重
    }
    // 空必填 fail-fast：全部空项上屏，不提交（login-form 同款）
    const missing = REQUIRED_FIELDS.filter(f => !values[f.key].trim()).map(
      f => `${f.label}不能为空`,
    );
    setErrors(missing);
    if (missing.length > 0) {
      return;
    }

    setSaving(true);
    try {
      if (targetId === undefined) {
        const [
          contractId,
          commissionCode,
          commissionDate,
          categoryCode,
          receivedBy,
          sampleSource,
          testCategory,
        ] = REQUIRED_FIELDS.map(f => values[f.key]);
        await service.createReceipt({
          contractId,
          commissionCode,
          commissionDate,
          categoryCode,
          receivedBy,
          sampleSource,
          testCategory,
        });
      } else {
        // PATCH 语义：只装配相对预填基线的改动字段（禁发空载荷）
        const changed: Partial<Record<(typeof REQUIRED_FIELDS)[number]['key'], string>> =
          {};
        for (const f of REQUIRED_FIELDS) {
          if (values[f.key] !== original?.[f.key]) {
            changed[f.key] = values[f.key];
          }
        }
        if (Object.keys(changed).length === 0) {
          setErrors(['无改动——更新载荷为空']);
          return;
        }
        await service.updateReceipt(targetId, changed);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable style={styles.backButton} onPress={onBack} testID="back-button">
            <Text style={styles.backText}>返回</Text>
          </Pressable>
        ) : null}
        <Text style={styles.title}>
          {targetId === undefined ? '新建接样单' : '编辑接样单'}
        </Text>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {loading ? <Text>加载中…</Text> : null}

      {!loading
        ? REQUIRED_FIELDS.map(f => (
            <View key={f.key} style={styles.field}>
              <TextInput
                style={styles.input}
                placeholder={f.label}
                value={values[f.key]}
                onChangeText={v => setValues(prev => ({...prev, [f.key]: v}))}
              />
            </View>
          ))
        : null}

      {errors.map(msg => (
        <Text key={msg} style={styles.fieldError}>
          {msg}
        </Text>
      ))}

      {!loading ? (
        <Pressable style={styles.saveButton} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveButtonText}>{saving ? '保存中…' : '保存'}</Text>
        </Pressable>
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
  field: {
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#ffffff',
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  fieldError: {
    color: '#dc2626',
    fontSize: 12,
    marginBottom: 6,
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontWeight: '500',
  },
});
