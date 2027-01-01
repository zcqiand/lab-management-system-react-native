/**
 * 语言选择器（2026-12-26 六语登录镜像波；flutter LanguageSwitcher 同构）。
 * 登录页底部单行触发（numberOfLines=1 防长语言名撑高撑破），点击弹 Modal 六语原生名。
 * testID：language-switcher / locale-row-<code>。
 */
import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, View} from 'react-native';
import {useI18n} from './provider';
import {LANGUAGE_NAMES, LOCALES} from './messages';

export function LanguageSwitcher(): React.JSX.Element {
  const {locale, setLocale, t} = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        testID="language-switcher"
        style={styles.trigger}
        onPress={() => setOpen(true)}>
        <Text style={styles.triggerText} numberOfLines={1}>
          {t('language.current', {label: LANGUAGE_NAMES[locale]})}
        </Text>
      </Pressable>
      <Modal visible={open} transparent animationType="none">
        <View style={styles.overlay}>
          <View style={styles.box}>
            <Text style={styles.title}>{t('language.pickerTitle')}</Text>
            {LOCALES.map(code => (
              <Pressable
                key={code}
                testID={`locale-row-${code}`}
                style={styles.row}
                onPress={() => {
                  setOpen(false);
                  setLocale(code);
                }}>
                <Text
                  style={locale === code ? styles.rowTextCurrent : styles.rowText}
                  numberOfLines={1}>
                  {locale === code ? `✓ ${LANGUAGE_NAMES[code]}` : LANGUAGE_NAMES[code]}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    marginTop: 8,
  },
  triggerText: {
    color: '#2563eb',
    fontSize: 13,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  box: {
    width: 280,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
  },
  rowText: {
    color: '#222222',
  },
  rowTextCurrent: {
    color: '#93a4bd',
  },
});
