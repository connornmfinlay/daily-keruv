// Initialise i18next (normally done by app/_layout.tsx) so screens rendered in isolation get real strings.
import './src/i18n';

// Official AsyncStorage jest mock (in-memory), so the persisted settings store works in tests.
// babel-jest hoists jest.mock above the import, so i18n already sees the mock.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
