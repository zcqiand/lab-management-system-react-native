module.exports = {
  root: true,
  extends: '@react-native',
  rules: {
    // 语句级 void 是 fire-and-forget 派发的正典形状（错误本屏收口、不回灌 onPress，
    // pending-promise 测试指纹依赖此形状）——只放开语句位，表达式位仍报（2026-12-15）。
    'no-void': [1, {allowAsStatement: true}],
  },
  overrides: [
    {
      // orval 生成物（suite-hard-rules §4「API 面只认生成物」，Do not edit manually）：
      // 模板自带 `// eslint-disable-next-line @typescript-eslint/no-redeclare` 注释，
      // 本仓 lint 配置不触发该规则 → 注释永远 unused，噪音在配置层豁免（2026-12-15，
      // saas-identity-platform-react-native 5921cc8 同形状回放）。
      files: ['src/api/endpoints/**'],
      rules: {
        'eslint-comments/no-unused-disable': 'off',
      },
    },
  ],
};
