// 界面文案目录（六语：zh-CN / zh-TW / en / ja / de / es）。
//
// 2026-12-26 多语言镜像波（方案 A：只翻译 UI chrome，测试/演示数据保持中文）。
// 默认 zh-CN，保持既有测试断言与选择器不变；键集合由 zh-CN 类型强制对齐，
// 占位符集合由 tests/i18n/i18n.test.ts 钉住。

export const LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'de', 'es'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'zh-CN';

export const LANGUAGE_NAMES: Record<Locale, string> = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  de: 'Deutsch',
  es: 'Español',
};

const zhCN = {
  'language.switch': '界面语言',
  'language.current': '界面语言：{label}',
  'language.pickerTitle': '选择语言',
  'app.loading': '加载中…',
  'config.title': '配置',
  'config.save': '保存',
  'login.username': '用户名',
  'login.password': '密码',
  'login.submit': '登录',
  'login.submitting': '登录中…',
  'login.backend.current': '当前后端：{label}',
  'login.backend.switch': '切换后端',
  'login.reconfigure': '重新配置',
  'login.backend.pickerTitle': '选择后端',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': '合格',
  'verdict.fail': '不合格',
} as const;

export type MessageKey = keyof typeof zhCN;

const zhTW: Record<MessageKey, string> = {
  'language.switch': '介面語言',
  'language.current': '介面語言：{label}',
  'language.pickerTitle': '選擇語言',
  'app.loading': '載入中…',
  'config.title': '設定',
  'config.save': '儲存',
  'login.username': '使用者名稱',
  'login.password': '密碼',
  'login.submit': '登入',
  'login.submitting': '登入中…',
  'login.backend.current': '目前後端：{label}',
  'login.backend.switch': '切換後端',
  'login.reconfigure': '重新設定',
  'login.backend.pickerTitle': '選擇後端',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': '合格',
  'verdict.fail': '不合格',
};

const en: Record<MessageKey, string> = {
  'language.switch': 'Language',
  'language.current': 'Language: {label}',
  'language.pickerTitle': 'Select language',
  'app.loading': 'Loading…',
  'config.title': 'Configuration',
  'config.save': 'Save',
  'login.username': 'Username',
  'login.password': 'Password',
  'login.submit': 'Sign in',
  'login.submitting': 'Signing in…',
  'login.backend.current': 'Current backend: {label}',
  'login.backend.switch': 'Switch backend',
  'login.reconfigure': 'Reconfigure',
  'login.backend.pickerTitle': 'Select backend',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': 'Pass',
  'verdict.fail': 'Fail',
};

const ja: Record<MessageKey, string> = {
  'language.switch': '表示言語',
  'language.current': '表示言語：{label}',
  'language.pickerTitle': '言語を選択',
  'app.loading': '読み込み中…',
  'config.title': '設定',
  'config.save': '保存',
  'login.username': 'ユーザー名',
  'login.password': 'パスワード',
  'login.submit': 'ログイン',
  'login.submitting': 'ログイン中…',
  'login.backend.current': '現在のバックエンド：{label}',
  'login.backend.switch': 'バックエンドを切り替え',
  'login.reconfigure': '再設定',
  'login.backend.pickerTitle': 'バックエンドを選択',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': '合格',
  'verdict.fail': '不合格',
};

const de: Record<MessageKey, string> = {
  'language.switch': 'Sprache',
  'language.current': 'Sprache: {label}',
  'language.pickerTitle': 'Sprache auswählen',
  'app.loading': 'Wird geladen…',
  'config.title': 'Konfiguration',
  'config.save': 'Speichern',
  'login.username': 'Benutzername',
  'login.password': 'Passwort',
  'login.submit': 'Anmelden',
  'login.submitting': 'Anmeldung läuft…',
  'login.backend.current': 'Aktuelles Backend: {label}',
  'login.backend.switch': 'Backend wechseln',
  'login.reconfigure': 'Neu konfigurieren',
  'login.backend.pickerTitle': 'Backend auswählen',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': 'Bestanden',
  'verdict.fail': 'Nicht bestanden',
};

const es: Record<MessageKey, string> = {
  'language.switch': 'Idioma',
  'language.current': 'Idioma: {label}',
  'language.pickerTitle': 'Seleccionar idioma',
  'app.loading': 'Cargando…',
  'config.title': 'Configuración',
  'config.save': 'Guardar',
  'login.username': 'Usuario',
  'login.password': 'Contraseña',
  'login.submit': 'Iniciar sesión',
  'login.submitting': 'Iniciando sesión…',
  'login.backend.current': 'Backend actual: {label}',
  'login.backend.switch': 'Cambiar backend',
  'login.reconfigure': 'Reconfigurar',
  'login.backend.pickerTitle': 'Seleccionar backend',
  'login.backend.option': '{label} · {baseUrl}',
  'login.backend.optionCurrent': '✓ {label} · {baseUrl}',
  // refdata-i18n Task 12 ②UI 字典（verdict 闭集展示文案）
  'verdict.pass': 'Conforme',
  'verdict.fail': 'No conforme',
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': zhCN,
  'zh-TW': zhTW,
  en,
  ja,
  de,
  es,
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
}

/** 模板占位符替换：{name} ← params.name；未提供占位符原样保留。 */
export function formatMessage(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

/** 取指定语言文案；当前语言缺失键回退 zh-CN；两边都缺返回键名本身。 */
export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const table = MESSAGES[locale] as Record<string, string>;
  const fallback = MESSAGES[DEFAULT_LOCALE] as Record<string, string>;
  const template = table[key] ?? fallback[key] ?? key;
  return formatMessage(template, params);
}
