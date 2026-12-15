/**
 * @format
 */

import React, {useEffect, useState} from 'react';
import {Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {createSession, type Session} from './src/session/session';
import {createAuthService, type AuthService} from './src/features/auth/auth-service';
import {LoginScreen} from './src/features/auth/login-screen';
import {setBackendKeyReader} from './src/config/app-config';
import {BackendStore} from './src/config/backend-store';
import {createAsyncStorageAdapter} from './src/config/async-storage-adapter';
import {KNOWN_BACKENDS} from './src/config/backend-registry';
import {ConfigScreen} from './src/features/config/config-screen';

interface AppProps {
  /** 测试注入口：缺省装配真实 session + orval client 链（composition root 不堆业务） */
  authService?: AuthService;
  /** 测试注入口：缺省装配 AsyncStorage 持久化 store（T2 四态路由） */
  backendStore?: BackendStore;
  /** 测试注入口：缺省内存 session——切换后端清会话断言用（T3） */
  session?: Session;
}

// composition root：会话/认证/后端配置装配 + 四态路由渲染。业务组件归 src/ 分层。
// 四态 = hydrating / unconfigured / login / home（spec builder check 裁定）。
// 锚文本（Maestro T8 依赖）：加载中… / 配置 / 保存 / 已登录 / 用户: <username> / 登出。
function App({
  authService,
  backendStore,
  session: sessionProp,
}: AppProps): React.JSX.Element {
  const [session] = useState(() => sessionProp ?? createSession());
  const [auth] = useState(() => authService ?? createAuthService({session}));
  const [store] = useState(
    () => backendStore ?? new BackendStore(createAsyncStorageAdapter()),
  );
  const [hydrated, setHydrated] = useState(false);
  const [configuredKey, setConfiguredKey] = useState<string | undefined>(undefined);
  const [reconfiguring, setReconfiguring] = useState(false);
  const [user, setUser] = useState<{id: string; username: string} | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let alive = true;

    (async () => {
      await store.hydrate();
      if (!alive) {
        return;
      }
      setBackendKeyReader(() => store.selectedKey);
      setConfiguredKey(store.selectedKey);
      setHydrated(true);
    })();

    return () => {
      alive = false;
    };
  }, [store]);

  const handleSaveConfig = async (key: string): Promise<void> => {
    await session.clear(); // 保存即清会话——android saveConfig 同款
    await store.select(key);
    setBackendKeyReader(() => store.selectedKey);
    setConfiguredKey(key);
    setUser(null);
    setReconfiguring(false);
  };

  const handleSwitchBackend = async (key: string): Promise<void> => {
    await store.select(key);
    session.clear(); // 换后端必清会话——旧 token 对新后端无意义（android selectBackend 同款）
    setBackendKeyReader(() => store.selectedKey);
    setConfiguredKey(key);
    setUser(null);
  };

  const handleReconfigure = (): void => {
    setReconfiguring(true); // 会话保留到下次保存时清——android reconfigure 同构
  };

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

  // 派生路由：hydrating 优先，reconfiguring 强制回配置屏，user 恒为 home，
  // 其次按是否已配置分 login/unconfigured。
  const backendLabel = KNOWN_BACKENDS.find(b => b.key === configuredKey)?.label;
  const phase: 'hydrating' | 'unconfigured' | 'login' | 'home' = !hydrated
    ? 'hydrating'
    : reconfiguring
    ? 'unconfigured'
    : user
    ? 'home'
    : configuredKey !== undefined
    ? 'login'
    : 'unconfigured';

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {phase === 'hydrating' ? (
        <Text>加载中…</Text>
      ) : phase === 'unconfigured' ? (
        <ConfigScreen backends={KNOWN_BACKENDS} onSave={handleSaveConfig} />
      ) : phase === 'login' ? (
        <LoginScreen
          authService={auth}
          onLoggedIn={setUser}
          backendKey={configuredKey}
          backendLabel={backendLabel}
          onSwitchBackend={handleSwitchBackend}
          onReconfigure={handleReconfigure}
        />
      ) : (
        /* T3 接线后端切换器 props；T4 user 分支换 HomeScreen */
        <View style={styles.sessionBox}>
          <Text style={styles.title}>已登录</Text>
          <Text style={styles.hint}>用户: {user?.username}</Text>
          <Pressable style={styles.button} onPress={handleLogout} disabled={loggingOut}>
            <Text style={styles.buttonText}>{loggingOut ? '登出中…' : '登出'}</Text>
          </Pressable>
        </View>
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
    paddingVertical: 10,
    paddingHorizontal: 32,
  },
  buttonText: {
    color: '#ffffff',
  },
});

export default App;
