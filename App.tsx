/**
 * @format
 */

import React, {useEffect, useState} from 'react';
import {SafeAreaView, StatusBar, StyleSheet, Text} from 'react-native';
import {createSession, type Session} from './src/session/session';
import {createAuthService, type AuthService} from './src/features/auth/auth-service';
import {LoginScreen} from './src/features/auth/login-screen';
import {setBackendKeyReader} from './src/config/app-config';
import {BackendStore} from './src/config/backend-store';
import {createAsyncStorageAdapter} from './src/config/async-storage-adapter';
import {KNOWN_BACKENDS} from './src/config/backend-registry';
import {ConfigScreen} from './src/features/config/config-screen';
import {HomeScreen, type HomeRouteKey} from './src/features/home/home-screen';
import type {CurrentUser, MyTenant} from './src/api/endpoints/model';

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
// 锚文本（Maestro T8 依赖）：加载中… / 配置 / 保存 / 用户名 / 密码 / 登录 / 登出 /
// 登出中…；home 锚归 HomeScreen（实验室管理/接样列表/…，T4 起）。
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
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  /** 工作台路由（T5-T7 逐屏接线；null=工作台本体） */
  const [route, setRoute] = useState<HomeRouteKey | null>(null);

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
    setRoute(null);
  };

  const handleSwitchBackend = async (key: string): Promise<void> => {
    await store.select(key);
    session.clear(); // 换后端必清会话——旧 token 对新后端无意义（android selectBackend 同款）
    setBackendKeyReader(() => store.selectedKey);
    setConfiguredKey(key);
    setUser(null);
    setRoute(null);
  };

  const handleReconfigure = (): void => {
    setReconfiguring(true); // 会话保留到下次保存时清——android reconfigure 同构
  };

  const handleSwitchTenant = async (tenantId: string): Promise<void> => {
    await auth.switchTenant(tenantId); // 会话已换发（applySwitchTenant）
    setUser(u => (u ? {...u} : u)); // 触发重渲染读新 snapshot（currentTenantId 跟随 ✓）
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
      setRoute(null);
    }
  };

  // 派生路由：hydrating 优先，reconfiguring 强制回配置屏，user 恒为 home，
  // 其次按是否已配置分 login/unconfigured。租户面每次渲染读会话快照。
  const backendLabel = KNOWN_BACKENDS.find(b => b.key === configuredKey)?.label;
  const snap = session.snapshot();
  const tenants: MyTenant[] = snap?.tenants ?? [];
  const currentTenantId = snap?.currentTenantId;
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
      ) : route ? (
        /* T5-T7 逐屏接线占位（receipts/assign/review/approval） */
        <Text>开发中…</Text>
      ) : user ? (
        <HomeScreen
          user={user}
          tenants={tenants}
          currentTenantId={currentTenantId}
          backendLabel={backendLabel ?? ''}
          onLogout={handleLogout}
          onNavigate={setRoute}
          onSwitchTenant={handleSwitchTenant}
        />
      ) : null}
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
