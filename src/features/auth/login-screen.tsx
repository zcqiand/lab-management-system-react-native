/**
 * 登录屏（REQ-2026-033 渲染契约）。装配面不挂 fn-ID（1.A⑯ 人裁先例）。
 *
 * 提交链：assembleLoginRequest fail-fast（空白即抛，不发请求）→ authService.login。
 * 失败信息原样透出（message 优先，形状见 auth-service fail()）。
 * 锚文本（Task 5 Maestro 依赖）：用户名 / 密码 / 登录 / 切换后端 / 重新配置。
 * 后端切换器（T3）：当前后端 label + Modal 七栈行（同值行 disabled）——android
 * BackendPickerSection 同构；后端清单直吃 backend-registry（正典七栈单源）。
 */
import React, {useState} from 'react';
import {Modal, Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {assembleLoginRequest} from './login-form';
import {KNOWN_BACKENDS} from '../../config/backend-registry';
import {LanguageSwitcher} from '../../i18n/language-switcher';
import {useI18n} from '../../i18n/provider';
import type {AuthService} from './auth-service';

interface LoginScreenProps {
  authService: AuthService;
  onLoggedIn: (user: {id: string; username: string}) => void;
  /** 当前选中后端 key（Modal 同值行 disabled 判定用） */
  backendKey?: string;
  /** 当前后端展示 label */
  backendLabel?: string;
  onSwitchBackend: (key: string) => void;
  onReconfigure: () => void;
}

export function LoginScreen({
  authService,
  onLoggedIn,
  backendKey,
  backendLabel,
  onSwitchBackend,
  onReconfigure,
}: LoginScreenProps): React.JSX.Element {
  const {t} = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const isProd = !__DEV__;

  const submit = async (): Promise<void> => {
    setError('');
    let request;
    try {
      request = assembleLoginRequest({username, password});
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e)); // fail-fast 上屏，不发请求
      return;
    }
    setBusy(true);
    try {
      const user = await authService.login(request);
      onLoggedIn(user);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.root}>
      <TextInput
        style={styles.input}
        placeholder={t('login.username')}
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder={t('login.password')}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={submit} disabled={busy}>
        <Text style={styles.buttonText}>
          {busy ? t('login.submitting') : t('login.submit')}
        </Text>
      </Pressable>
      {backendLabel ? (
        <Text style={styles.hint}>
          {t('login.backend.current', {label: backendLabel})}
        </Text>
      ) : null}
      <Pressable
        style={styles.linkButton}
        onPress={() => {
          if (busy) {
            return; // busy 守卫（终审 Important-3）：登录未决期间切换=旧会话 token 跨后端竞态
          }
          setSwitcherOpen(true);
        }}>
        <Text style={styles.linkText}>{t('login.backend.switch')}</Text>
      </Pressable>
      <Pressable
        style={styles.linkButton}
        onPress={() => {
          if (busy) {
            return; // 同款：登录未决期间不重走配置
          }
          onReconfigure();
        }}>
        <Text style={styles.linkText}>{t('login.reconfigure')}</Text>
      </Pressable>
      <LanguageSwitcher />
      <Modal visible={switcherOpen} transparent animationType="none">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{t('login.backend.pickerTitle')}</Text>
            {KNOWN_BACKENDS.map(b => {
              const isCurrent = b.key === backendKey;
              return (
                <Pressable
                  key={b.key}
                  style={styles.modalRow}
                  disabled={isCurrent}
                  testID={`switch-row-${b.key}`}
                  onPress={() => {
                    if (!isCurrent && !busy) {
                      // 同值行 disabled 双保险（RNTL 不查 disabled）；
                      // busy 守卫兜 Modal 已开、登录才落定的窗口（Important-3 同族）
                      setSwitcherOpen(false);
                      onSwitchBackend(b.key);
                    }
                  }}>
                  <Text
                    style={isCurrent ? styles.modalRowTextCurrent : styles.modalRowText}
                    numberOfLines={1}>
                    {isCurrent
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
              );
            })}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  // 布局正典 = android MainActivity LoginScreen：Column(fillMaxSize + 24dp, Center)，
  // 输入框 fillMaxWidth——屏根禁 alignItems:'center'（T8 用户实测「界面没有铺全」：
  // App 根同款挤压指纹，输入框钉宽 240dp 是转录走样）。
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  input: {
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    marginBottom: 12,
  },
  error: {
    color: '#c00',
    marginBottom: 8,
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  buttonText: {
    color: '#fff',
  },
  hint: {
    marginTop: 12,
    fontSize: 12,
    color: '#888888',
  },
  linkButton: {
    marginTop: 8,
  },
  linkText: {
    color: '#2563eb',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBox: {
    width: 280,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#dddddd',
  },
  modalRowText: {
    color: '#222222',
  },
  modalRowTextCurrent: {
    color: '#93a4bd',
  },
});
