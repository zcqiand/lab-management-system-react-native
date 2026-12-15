/**
 * Home 工作台（T4，android HomeDashboard.kt 同构，swift AccountView 同位）。
 * 布局：顶栏（实验室管理 + 后端只读徽标 + 登出）→ 资料卡（displayName||username +
 * roleCode）→ 租户条（租户 X · 成员 N，点击弹切换租户 Modal，无可切换租户不可点）→
 * 工作台 2×2 四入口（receipts/assign/review/approval，T5-T7 逐屏接线）。
 * 锚文本（Maestro T8 依赖）：实验室管理 / 登出 / 登出中… / 接样列表 / 任务分配 /
 * 报告审核 / 报告批准 / 工作台 / 切换租户 / 切换到 X / 取消。
 * 装配面不挂 fn-ID（1.A⑯ 先例）。
 */
import React, {useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import type {CurrentUser, MyTenant} from '../../api/endpoints/model';

export type HomeRouteKey = 'receipts' | 'assign' | 'review' | 'approval';

interface HomeScreenProps {
  user: CurrentUser;
  tenants: MyTenant[];
  currentTenantId?: string;
  backendLabel: string;
  onLogout: () => void;
  onNavigate: (key: HomeRouteKey) => void;
  /** 切换租户（失败 reject——错误由本屏内联上屏，终审 ⑧：静默吞错退役） */
  onSwitchTenant: (tenantId: string) => Promise<void>;
}

/** 工作台 2×2 入口数据面（android HomeEntryGrid 同构：IA 四入口路由键不变）。 */
const HOME_ENTRIES: ReadonlyArray<{key: HomeRouteKey; title: string; glyph: string}> = [
  {key: 'receipts', title: '接样列表', glyph: '接'},
  {key: 'assign', title: '任务分配', glyph: '派'},
  {key: 'review', title: '报告审核', glyph: '审'},
  {key: 'approval', title: '报告批准', glyph: '批'},
];

export function HomeScreen({
  user,
  tenants,
  currentTenantId,
  backendLabel,
  onLogout,
  onNavigate,
  onSwitchTenant,
}: HomeScreenProps): React.JSX.Element {
  const [busy, setBusy] = useState(false); // 登出 promise 未决期间防重
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  // 切换租户失败上屏（终审 ⑧）：App.handleSwitchTenant 的 rejection 原为
  // unhandled promise（Home onPress 不返回 promise）——此处收口内联展示。
  const handleSwitchTenant = async (tenantId: string): Promise<void> => {
    setSwitchError(null);
    try {
      await onSwitchTenant(tenantId);
    } catch (e) {
      setSwitchError(e instanceof Error ? e.message : String(e));
    }
  };

  const handleLogout = async (): Promise<void> => {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await onLogout();
    } finally {
      setBusy(false);
    }
  };

  // 当前租户显示名：成员表真值优先，退回租户 ID（android currentTenantName 同构）
  const currentTenantName =
    tenants.find(t => t.tenantId === currentTenantId)?.name ?? currentTenantId ?? '—';
  const others = tenants.filter(t => t.tenantId !== currentTenantId);
  const displayName = user.displayName || user.username; // || 回退链（禁空串兜底陷阱）

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Text style={styles.title}>实验室管理</Text>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{backendLabel}</Text>
          </View>
        </View>
        <Pressable style={styles.linkButton} onPress={handleLogout} disabled={busy}>
          <Text style={styles.linkText}>{busy ? '登出中…' : '登出'}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{displayName.trim().charAt(0)}</Text>
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.profileName}>{displayName}</Text>
          {user.roleCode ? <Text style={styles.profileRole}>{user.roleCode}</Text> : null}
        </View>
      </View>

      <Pressable
        style={styles.tenantBar}
        disabled={busy || others.length === 0}
        onPress={() => {
          if (others.length > 0) {
            setSwitchOpen(true); // 无他租户不可点（android TenantBar 同构）
          }
        }}>
        <Text style={styles.tenantText}>
          {tenants.length === 0
            ? '租户 — · 无成员关系'
            : `租户 ${currentTenantName} · 成员 ${tenants.length}`}
        </Text>
      </Pressable>

      {switchError ? <Text style={styles.switchError}>{switchError}</Text> : null}

      <Text style={styles.sectionTitle}>工作台</Text>
      {[0, 2].map(rowStart => (
        <View key={rowStart} style={styles.gridRow}>
          {HOME_ENTRIES.slice(rowStart, rowStart + 2).map(entry => (
            <Pressable
              key={entry.key}
              style={styles.entryCard}
              testID={`home-entry-${entry.key}`}
              onPress={() => onNavigate(entry.key)}>
              <View style={styles.entryGlyph}>
                <Text style={styles.entryGlyphText}>{entry.glyph}</Text>
              </View>
              <Text style={styles.entryTitle}>{entry.title}</Text>
            </Pressable>
          ))}
        </View>
      ))}

      <Modal visible={switchOpen} transparent animationType="none">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>切换租户</Text>
            {others.map(t => (
              <Pressable
                key={t.tenantId}
                style={styles.modalRow}
                testID={`tenant-row-${t.tenantId}`}
                onPress={() => {
                  setSwitchOpen(false);
                  void handleSwitchTenant(t.tenantId); // 语句式派发（错误已本屏收口，不回灌 onPress）
                }}>
                <Text style={styles.modalRowText}>切换到 {t.name}</Text>
              </Pressable>
            ))}
            <Pressable style={styles.modalRow} onPress={() => setSwitchOpen(false)}>
              <Text style={styles.modalRowTextCancel}>取消</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
  },
  topBarLeft: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: '600',
  },
  badge: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: '#dbeafe',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    color: '#1d4ed8',
  },
  linkButton: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  linkText: {
    color: '#6b7280',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  cardBody: {
    flex: 1,
    marginLeft: 12,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '600',
  },
  profileRole: {
    marginTop: 2,
    fontSize: 12,
    color: '#6b7280',
  },
  tenantBar: {
    marginTop: 8,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  tenantText: {
    fontSize: 12,
    color: '#6b7280',
  },
  switchError: {
    color: '#dc2626',
    fontSize: 12,
    marginTop: 8,
  },
  sectionTitle: {
    marginTop: 16,
    marginBottom: 8,
    marginLeft: 4,
    fontSize: 16,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  entryCard: {
    flex: 1,
    marginHorizontal: 6,
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 16,
  },
  entryGlyph: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryGlyphText: {
    fontSize: 16,
    color: '#1d4ed8',
  },
  entryTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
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
  modalRowTextCancel: {
    color: '#6b7280',
  },
});
