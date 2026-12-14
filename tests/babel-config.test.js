/**
 * babel.config.js 门控契约（2026-12-15 终审修复波）。
 *
 * 门控必须按 babel caller 判定，不按 NODE_ENV：
 *   - metro caller → env 内联（编译期烘焙），即使 shell 带了 NODE_ENV=test
 *     （2026-12-12 家族实付形态：NODE_ENV=test 污染让烘焙静默失效）。
 *   - babel-jest caller（jest 门）→ 不内联，即使 NODE_ENV 被外部设成
 *     production——app-config fail-fast 语义保持可被运行时 process.env 驱动。
 * 探针 = @babel/core transformSync 直调（metro worker 层无关，隔离插件层）。
 */
const path = require('path');

const SNIPPET =
  'const u = process.env.RN_API_BASE_URL; const r = process.env.RN_LAB_RULES_API_URL;';
const LITERAL = '"http://10.0.2.2:5204"';

function transformWith(callerName) {
  // 每次探针强制新鲜 require @babel/core：babel 对 config 文件的求值结果有进程内
  // 缓存，object 形态配置只在首次加载时读一次 NODE_ENV——不重置会吃到上一场景的
  // 求值结果，红灯方向 2 会被缓存假过。
  jest.resetModules();
  const {transformSync} = require('@babel/core');
  const savedEnv = process.env.NODE_ENV;
  const savedBase = process.env.RN_API_BASE_URL;
  process.env.RN_API_BASE_URL = 'http://10.0.2.2:5204';
  try {
    return transformSync(SNIPPET, {
      filename: 'probe.js',
      configFile: path.join(__dirname, '..', 'babel.config.js'),
      babelrc: false,
      caller: {name: callerName},
    }).code;
  } finally {
    if (savedBase === undefined) {
      delete process.env.RN_API_BASE_URL;
    } else {
      process.env.RN_API_BASE_URL = savedBase;
    }
    process.env.NODE_ENV = savedEnv;
  }
}

describe('babel 门控按 caller（metro 烘焙 / jest 保 fail-fast）', () => {
  it('metro caller：NODE_ENV=test 也不影响烘焙，env 内联', () => {
    process.env.NODE_ENV = 'test';
    const code = transformWith('metro');
    expect(code).toContain(LITERAL);
    expect(code).not.toContain('process.env.RN_API_BASE_URL');
  });

  it('babel-jest caller：NODE_ENV=production 也不烘焙，env 表达式保留', () => {
    process.env.NODE_ENV = 'production';
    const code = transformWith('babel-jest');
    expect(code).toContain('process.env.RN_API_BASE_URL');
    expect(code).not.toContain(LITERAL);
  });
});
