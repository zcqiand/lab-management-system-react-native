'use strict';

// env 编译期烘焙门控按 babel caller 判定（2026-12-15 终审修复：原按 NODE_ENV 键控
// 两个方向都不对称——jest 被外部设成 production 会误烘焙、NODE_ENV=test 的 shell
// 起 metro 会漏烘焙，都是 2026-12-12 家族实付过的 NODE_ENV 污染形态）。
//   metro caller → 内联（编译期烘焙，include 白名单限双键）
//   其他 caller（babel-jest 等）→ 不内联——app-config fail-fast 语义保持可被
//   运行时 process.env 操作驱动（tests/app-config.test.ts 依赖此形状）。
// api.cache(false) 与 api.caller() 互斥（"Caching has already been configured"）——
// api.caller 本身就把缓存键定在 caller 上，天然不跨 caller 缓存。
module.exports = function (api) {
  const isMetro = api.caller(c => c !== null && c.name === 'metro');
  return {
    presets: ['module:@react-native/babel-preset'],
    plugins: [
      ...(isMetro
        ? [
            [
              'transform-inline-environment-variables',
              {include: ['RN_API_BASE_URL', 'RN_LAB_RULES_API_URL']},
            ],
          ]
        : []),
    ],
  };
};
