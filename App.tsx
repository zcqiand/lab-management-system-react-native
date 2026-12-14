/**
 * @format
 */

import React, {useState} from 'react';
import {Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {createSession} from './src/session/session';
import {createAuthService, type AuthService} from './src/features/auth/auth-service';
import {LoginScreen} from './src/features/auth/login-screen';

interface AppProps {
  /** 测试注入口：缺省装配真实 session + orval client 链（composition root 不堆业务） */
  authService?: AuthService;
}

// composition root：会话/认证装配 + 会话态切换渲染。业务组件归 src/ 分层。
// 锚文本（Task 5 Maestro 依赖）：已登录 / 用户: <username> / 登出。
function App({authService}: AppProps): React.JSX.Element {
  const [auth] = useState(
    () => authService ?? createAuthService({session: createSession()}),
  );
  const [user, setUser] = useState<{id: string; username: string} | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async (): Promise<void> => {
    if (loggingOut) {
      return; // 防重：登出 promise 未决期间重复触发直接忽略
    }
    setLoggingOut(true);
    try {
      await auth.logout();
    } finally {
      setUser(null); // 网络失败也要回登录屏——本地会话不残留（同 auth-service 纪律）
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {user ? (
        <View style={styles.sessionBox}>
          <Text style={styles.title}>已登录</Text>
          <Text style={styles.hint}>用户: {user.username}</Text>
          <Pressable style={styles.button} onPress={handleLogout} disabled={loggingOut}>
            <Text style={styles.buttonText}>{loggingOut ? '登出中…' : '登出'}</Text>
          </Pressable>
        </View>
      ) : (
        <LoginScreen authService={auth} onLoggedIn={setUser} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBox: {
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
  },
  hint: {
    marginTop: 8,
    fontSize: 12,
    color: '#888888',
  },
  button: {
    marginTop: 16,
    backgroundColor: '#2563eb',
    borderRadius: 4,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  buttonText: {
    color: '#fff',
  },
});

export default App;
