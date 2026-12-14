module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // env 编译期烘焙：只对 metro 变换生效（caller 名单制）。jest/babel-jest 的
    // caller 不内联——app-config fail-fast 测试保持动态读 process.env，语义不变。
    ...(process.env.NODE_ENV === 'test'
      ? []
      : [
          [
            'transform-inline-environment-variables',
            {include: ['RN_API_BASE_URL', 'RN_LAB_RULES_API_URL']},
          ],
        ]),
  ],
};
