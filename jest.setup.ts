import { AssetRegistry } from 'react-native';

// Initialise i18next (normally done by app/_layout.tsx) so screens rendered in isolation get real strings.
import './src/i18n';

// jest-expo transforms every asset require to `module.exports = 1` and mocks
// `react-native/asset-registry`, but from React Native 0.88 expo-asset reads the registry
// through `import { AssetRegistry } from 'react-native'`, which that mock no longer covers.
// Register one placeholder so asset id 1 resolves, as it did under the mock.
AssetRegistry.registerAsset({
  fileSystemLocation: '/assets',
  httpServerLocation: '/assets',
  name: 'placeholder',
  type: 'png',
  scales: [1],
  hash: 'md5',
  width: 1,
  height: 1,
});

// Official AsyncStorage jest mock (in-memory), so the persisted settings store works in tests.
// babel-jest hoists jest.mock above the import, so i18n already sees the mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
