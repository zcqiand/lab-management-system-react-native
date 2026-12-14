/**
 * 七栈后端注册表（2026-12-15 RN 功能对齐 android 批）。
 * 正典镜像 lab-management-system-react src/api/backend-config.ts KNOWN_BACKENDS
 * （2026-12-04 人裁扩容七栈；label 与 android BackendSelectorTest 逐字同源）。
 * dev 端口 SSOT：multi-repo-family.md §6（5200 段 = lab）——RN 是模拟器栈，
 * dev 表用 10.0.2.2（Android 模拟器宿主回环，android KnownBackends 同构）。
 * prod 域名 SSOT：家族档案 lab.md（lab-<stack>.xiangru.uk）。
 * 不入列（挂账同 react）：kotlin/ktor、django（骨架未进 deploy 链）、
 * rules（规则服务非整站后端）、print（独立渲染器）。
 */
export interface BackendEntry {
  key: string;
  label: string;
  devBase: string;
  prodBase: string;
}

const KNOWN_KEYS = [
  ['nextjs', 5201, 'Next.js API'],
  ['aspnetcore', 5204, 'ASP.NET Core'],
  ['springboot', 5205, 'Spring Boot'],
  ['rails', 5206, 'Rails API'],
  ['fastapi', 5207, 'FastAPI'],
  ['laravel', 5210, 'Laravel'],
  ['go', 5211, 'Go API'],
] as const;

export const KNOWN_BACKENDS: readonly BackendEntry[] = KNOWN_KEYS.map(
  ([key, port, label]) => ({
    key,
    label,
    devBase: `http://10.0.2.2:${port}`,
    prodBase: `https://lab-${key}.xiangru.uk`,
  }),
);

/** 未知 key 直接 throw（fail-fast，防脏值静默失效——react setBackendOverride 同款） */
export function resolveBackendUrl(key: string, isProd: boolean): string {
  const entry = KNOWN_BACKENDS.find(b => b.key === key);

  if (!entry) {
    throw new Error(`未知后端 key: ${key}`);
  }

  return isProd ? entry.prodBase : entry.devBase;
}
