/**
 * 配置屏（2026-12-15 RN 四功能对齐 android 批 T2）。
 * 首启强制配置屏（android NeedsSetup 同构）：7 栈列表（label · base）+ 选中 ✓ +
 * 保存（未选中禁用）。锚文本：配置 / 保存——Maestro T8 依赖。
 * 装配面不挂 fn-ID（1.A⑯ 先例）。
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import type {BackendEntry} from '../../config/backend-registry';
import {useI18n} from '../../i18n/provider';

interface ConfigScreenProps {
  backends: readonly BackendEntry[];
  selectedKey?: string;
  onSave: (key: string) => void;
}

export function ConfigScreen({
  backends,
  selectedKey,
  onSave,
}: ConfigScreenProps): React.JSX.Element {
  const {t} = useI18n();
  const [picked, setPicked] = useState<string | undefined>(selectedKey);
  const isProd = !__DEV__;

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t('config.title')}</Text>
      {backends.map(b => (
        <Pressable
          key={b.key}
          style={styles.row}
          onPress={() => setPicked(b.key)}
          testID={`backend-row-${b.key}`}>
          <Text numberOfLines={1}>
            {picked === b.key
              ? t('login.backend.optionCurrent', {
                  label: b.label,
                  baseUrl: isProd ? b.prodBase : b.devBase,
                })
              : t('login.backend.option', {
                  label: b.label,
                  baseUrl: isProd ? b.prodBase : b.devBase,
                })}
          </Text>
        </Pressable>
      ))}
      <Pressable
        style={[styles.saveButton, !picked && styles.saveDisabled]}
        disabled={!picked}
        onPress={() => {
          if (picked) {
            onSave(picked); // 未选中禁用兜底由 disabled+if 双保险（RNTL 不查 disabled）
          }
        }}>
        <Text style={picked ? styles.saveText : styles.saveTextDisabled}>
          {t('config.save')}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 12,
  },
  row: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
  },
  saveButton: {
    marginTop: 20,
    alignItems: 'center',
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingVertical: 12,
  },
  saveDisabled: {
    backgroundColor: '#93a4bd',
  },
  saveText: {
    color: '#ffffff',
  },
  saveTextDisabled: {
    color: '#e2e8f0',
  },
});
