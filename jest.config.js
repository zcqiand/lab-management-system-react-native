// transformIgnorePatterns：AsyncStorage 是 ESM 包（lib/module），须进 babel
// transform 面（2026-12-15 运行时后端配置批）；RN preset 缺省忽略全部
// node_modules，覆盖为「忽略全部但放行 react-native 家族 + async-storage」。
module.exports = {
  preset: '@react-native/jest-preset',
  reporters: ['default', '<rootDir>/tests/fnReporter.js'],
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-async-storage)/)',
  ],
};
