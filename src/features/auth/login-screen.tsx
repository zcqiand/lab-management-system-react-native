/**
 * 登录屏（REQ-2026-033 渲染契约）。装配面不挂 fn-ID（1.A⑯ 人裁先例）。
 *
 * 提交链：assembleLoginRequest fail-fast（空白即抛，不发请求）→ authService.login。
 * 失败信息原样透出（message 优先，形状见 auth-service fail()）。
 * 锚文本（Task 5 Maestro 依赖）：用户名 / 密码 / 登录。
 */
import React, {useState} from 'react';
import {Pressable, StyleSheet, Text, TextInput, View} from 'react-native';
import {assembleLoginRequest} from './login-form';
import type {AuthService} from './auth-service';

interface LoginScreenProps {
  authService: AuthService;
  onLoggedIn: (user: {id: string; username: string}) => void;
}

export function LoginScreen({
  authService,
  onLoggedIn,
}: LoginScreenProps): React.JSX.Element {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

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
        placeholder="用户名"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="密码"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={submit} disabled={busy}>
        <Text style={styles.buttonText}>{busy ? '登录中…' : '登录'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    width: 240,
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
});
