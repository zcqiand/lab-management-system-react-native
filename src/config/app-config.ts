/**
 * 后端 API 基址与 rules 服务基址（2026-12-15 RN 功能对齐 android 批）。
 * 值源从编译期 env 烘焙改运行时后端配置：App 启动接线 BackendStore（接线口
 * setBackendKeyReader），未配置/陈旧 key 直接 throw——禁止默认值兜底
 * （suite-hard-rules §1，ADR-0019/ADR-0044 同源纪律）。android 的
 * 静默归一 DEFAULT_KEY 行为不镜像（spec builder check 裁定）。
 * dev/prod 判定 = !__DEV__（编译期常量，android isProdBuild 同构）；
 * rules 域地址派生化（不用户选）：dev 10.0.2.2:5214 / prod lab-rules.xiangru.uk。
 * mutator 每请求重解析（resolveRulesBase(url) ?? apiBaseUrl()），传输层零改动。
 */
import {resolveBackendUrl} from './backend-registry';

let backendKeyReader: (() => string | undefined) | null = null;

/** App 启动接线（App.tsx）；测试用例直接注 () => key。 */
export function setBackendKeyReader(read: () => string | undefined): void {
  backendKeyReader = read;
}

function requireConfiguredKey(): string {
  const key = backendKeyReader?.();

  if (!key) {
    throw new Error(
      '后端未配置。禁止默认值兜底（suite-hard-rules §1）；请先在配置屏选择后端。',
    );
  }

  return key;
}

/** dev 模拟器走 10.0.2.2 宿主回环；release 走家族域名（本批前瞻面，deploy 非目标）。 */
export function apiBaseUrl(): string {
  return resolveBackendUrl(requireConfiguredKey(), !__DEV__);
}

/** rules 服务基址派生表（选中后端是否 prod 决定，纯函数——配置态无关）。 */
export function rulesBaseUrlFor(isProd: boolean): string {
  return isProd ? 'https://lab-rules.xiangru.uk' : 'http://10.0.2.2:5214';
}

export function rulesApiBaseUrl(): string {
  requireConfiguredKey();
  return rulesBaseUrlFor(!__DEV__);
}
