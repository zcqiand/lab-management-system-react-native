/**
 * @format
 */

import React, {useEffect, useState} from 'react';
import {StatusBar, StyleSheet, Text, View} from 'react-native';
import {createSession, type Session} from './src/session/session';
import {createAuthService, type AuthService} from './src/features/auth/auth-service';
import {LoginScreen} from './src/features/auth/login-screen';
import {setBackendKeyReader} from './src/config/app-config';
import {BackendStore} from './src/config/backend-store';
import {createAsyncStorageAdapter} from './src/config/async-storage-adapter';
import {KNOWN_BACKENDS} from './src/config/backend-registry';
import {ConfigScreen} from './src/features/config/config-screen';
import {HomeScreen, type HomeRouteKey} from './src/features/home/home-screen';
import {ReceiptsListScreen} from './src/features/receipts/receipts-list-screen';
import {ReceiptDetailScreen} from './src/features/receipts/receipt-detail-screen';
import {ReceiptFormScreen} from './src/features/receipts/receipt-form-screen';
import {AssignQueueScreen} from './src/features/assign/assign-queue-screen';
import {AssignSheet} from './src/features/assign/assign-sheet';
import {
  createReportFlowService,
  type ReportFlowService,
} from './src/features/report-flow/report-flow-service';
import {
  ReportQueueScreen,
  type ReportPhaseKey,
} from './src/features/report-flow/report-queue-screen';
import type {SampleReceipt} from './src/api/endpoints/model';
import {
  createReceiptService,
  type ReceiptService,
} from './src/features/receipts/receipt-service';
import type {CurrentUser, MyTenant} from './src/api/endpoints/model';
import {I18nProvider, useI18n} from './src/i18n/provider';
import {LocaleStore} from './src/i18n/locale-store';

interface AppProps {
  /** 测试注入口：缺省装配真实 session + orval client 链（composition root 不堆业务） */
  authService?: AuthService;
  /** 测试注入口：缺省装配 AsyncStorage 持久化 store（T2 四态路由） */
  backendStore?: BackendStore;
  /** 测试注入口：缺省内存 session——切换后端清会话断言用（T3） */
  session?: Session;
  /** 测试注入口：缺省装配真实 ReceiptService（T5 接样三屏路由） */
  receiptService?: ReceiptService;
  /** 测试注入口：缺省装配真实 ReportFlowService（T7 报告队列路由） */
  reportService?: ReportFlowService;
  /** 测试注入口：缺省 AsyncStorage 持久化界面语言 store（六语登录镜像波） */
  localeStore?: LocaleStore;
}

/** 工作台子路由：null=工作台本体；receipts 三态=list/detail/form（T5 起）。 */
interface ReceiptRoute {
  screen: 'list' | 'detail' | 'form';
  detailId?: string;
}

// composition root：会话/认证/后端配置/界面语言装配 + 四态路由渲染。业务组件归 src/ 分层。
// 四态 = hydrating / unconfigured / login / home（spec builder check 裁定）。
// 锚文本（Maestro T8 依赖）：加载中… / 配置 / 保存 / 用户名 / 密码 / 登录 / 登出 /
// 登出中…；home 锚归 HomeScreen（实验室管理/接样列表/…，T4 起）。
function App(props: AppProps): React.JSX.Element {
  const [localeStore] = useState(
    () => props.localeStore ?? new LocaleStore(createAsyncStorageAdapter()),
  );
  return (
    <I18nProvider store={localeStore}>
      <AppContent {...props} />
    </I18nProvider>
  );
}

function AppContent({
  authService,
  backendStore,
  session: sessionProp,
  receiptService,
  reportService,
}: AppProps): React.JSX.Element {
  const {t} = useI18n();
  const [session] = useState(() => sessionProp ?? createSession());
  const [auth] = useState(() => authService ?? createAuthService({session}));
  const [receipts] = useState(() => receiptService ?? createReceiptService({session}));
  const [reports] = useState(() => reportService ?? createReportFlowService({session}));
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
  /** 接样子路由（T5）：列表 → 详情 → 表单 */
  const [receiptRoute, setReceiptRoute] = useState<ReceiptRoute | null>(null);
  /** 分配弹层目标（T6）：null=队列本体；保存后 bump 计数驱动队列重查 */
  const [assignTarget, setAssignTarget] = useState<SampleReceipt | null>(null);
  const [assignRefresh, setAssignRefresh] = useState(0);
  /** 报告详情路由（T7）：phase 决定动作面（actReview/actApprove） */
  const [reportDetail, setReportDetail] = useState<{
    phase: ReportPhaseKey;
    id: string;
  } | null>(null);

  useEffect(() => {
    let alive = true;

    (async () => {
      // hydrate 异常降级（终审 Important-4）：存储层故障不永久卡 hydrating——
      // selectedKey 读不到即未配置，进配置屏重走（fail-fast 语义保留：配置缺失
      // 仍 throw，只是不把 UI 永久钉在加载态）。
      try {
        await store.hydrate();
      } catch {
        setHydrated(true);
        return;
      }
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
    setReceiptRoute(null);
    setAssignTarget(null);
    setReportDetail(null);
  };

  const handleSwitchBackend = async (key: string): Promise<void> => {
    await store.select(key);
    session.clear(); // 换后端必清会话——旧 token 对新后端无意义（android selectBackend 同款）
    setBackendKeyReader(() => store.selectedKey);
    setConfiguredKey(key);
    setUser(null);
    setRoute(null);
    setReceiptRoute(null);
    setAssignTarget(null);
    setReportDetail(null);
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
      setReceiptRoute(null);
      setAssignTarget(null);
      setReportDetail(null);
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
  // 接样子路由：入口首次进入缺省列表态（receiptRoute 与 route 分置，退出各自清）
  const effectiveReceiptRoute: ReceiptRoute | null =
    route === 'receipts' ? receiptRoute ?? {screen: 'list'} : null;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      {phase === 'hydrating' ? (
        <Text>{t('app.loading')}</Text>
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
      ) : effectiveReceiptRoute ? (
        /* T5 接样三态：列表 → 详情 → 表单（返回语义经 onOpenDetail/onEdit/onSaved 回退） */
        effectiveReceiptRoute.screen === 'list' ? (
          <ReceiptsListScreen
            service={receipts}
            onBack={() => {
              setRoute(null);
              setReceiptRoute(null);
            }}
            onOpenDetail={id => setReceiptRoute({screen: 'detail', detailId: id})}
            onNew={() => setReceiptRoute({screen: 'form'})}
          />
        ) : effectiveReceiptRoute.screen === 'detail' ? (
          <ReceiptDetailScreen
            service={receipts}
            id={effectiveReceiptRoute.detailId ?? ''}
            onBack={() => setReceiptRoute({screen: 'list'})}
            onEdit={() =>
              setReceiptRoute({screen: 'form', detailId: effectiveReceiptRoute.detailId})
            }
            onDeleted={() => setReceiptRoute({screen: 'list'})}
          />
        ) : (
          <ReceiptFormScreen
            service={receipts}
            targetId={effectiveReceiptRoute.detailId}
            // 返回语义（终审 Important-1）：从详情进来回详情，从列表新建回列表
            onBack={() =>
              setReceiptRoute(
                effectiveReceiptRoute.detailId !== undefined
                  ? {screen: 'detail', detailId: effectiveReceiptRoute.detailId}
                  : {screen: 'list'},
              )
            }
            onSaved={() => setReceiptRoute({screen: 'list'})}
          />
        )
      ) : route === 'assign' ? (
        /* T6 分配队列：pin task_assignment；行进安排弹层（保存后重查） */
        <>
          <AssignQueueScreen
            key={assignRefresh}
            service={receipts}
            onBack={() => setRoute(null)}
            onOpenDetail={setAssignTarget}
          />
          {assignTarget ? (
            <AssignSheet
              service={receipts}
              receipt={assignTarget}
              onSave={() => {
                setAssignTarget(null);
                setAssignRefresh(n => n + 1);
              }}
              onCancel={() => setAssignTarget(null)}
              onSubmit={() => {
                setAssignTarget(null);
                setAssignRefresh(n => n + 1);
              }}
            />
          ) : null}
        </>
      ) : (route === 'review' || route === 'approval') && !reportDetail ? (
        /* T7 报告队列：pin 阶段态 + 三态过滤 chips；行进详情（动作面随 phase） */
        <ReportQueueScreen
          service={reports}
          phase={route}
          onBack={() => setRoute(null)}
          onOpenDetail={id => setReportDetail({phase: route, id})}
        />
      ) : reportDetail ? (
        /* T7 报告详情：复用 ReceiptDetailScreen，动作面 submitLabel/act 随 phase 装配 */
        <ReceiptDetailScreen
          service={receipts}
          id={reportDetail.id}
          onBack={() => setReportDetail(null)}
          onEdit={() => undefined}
          onDeleted={() => setReportDetail(null)}
          reportAction={{
            submitLabel: reportDetail.phase === 'review' ? '审核通过' : '批准',
            act: reportDetail.phase === 'review' ? reports.actReview : reports.actApprove,
          }}
        />
      ) : route ? (
        /* 工作台路由兜底占位（T5-T7 已全部接线，此分支理论不可达） */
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    // SafeAreaView（react-native 内建）已弃用退役为 View：edge-to-edge 下它本就不生效
    // （T8 实付指纹），状态条避让由下方 paddingTop 手工承担，行为等价（2026-12-15，
    // saas-identity-platform-react-native 5921cc8 同形状回放）。
    // justifyContent 留给 hydrating 单 Text 居中；flex:1 屏根填满后 centering 不生效。
    justifyContent: 'center',
    // 禁 alignItems:'center'（T8 实付指纹）：center 会把 flex:1 屏根压成内容宽窄柱
    // （640px/1080），home 2×2 入口卡挤到单字一行，第二行单元 a11y bounds 反转
    // （top>bottom）→ Maestro 判不可见弃节点（tap 报告审核 Element not found）。
    // 屏根一律通栏拉伸，宽度编排归各屏自己。
    paddingTop: StatusBar.currentHeight ?? 0,
  },
});

export default App;
