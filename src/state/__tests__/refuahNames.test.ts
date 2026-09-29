import AsyncStorage from '@react-native-async-storage/async-storage';

import { REFUAH_NAMES_STORAGE_KEY, useRefuahNames } from '../refuahNames';

const initial = useRefuahNames.getState();

beforeEach(() => useRefuahNames.setState(initial, true));

describe('refuah names store', () => {
  it('adds a trimmed, active entry and ignores a blank name', () => {
    const id = useRefuahNames.getState().add({ name: ' משה ', parentName: ' שרה ', gender: 'm' });
    expect(useRefuahNames.getState().add({ name: '  ', parentName: 'x', gender: 'f' })).toBeNull();
    expect(useRefuahNames.getState().entries).toEqual([
      { id, name: 'משה', parentName: 'שרה', gender: 'm', active: true },
    ]);
  });

  it('edits, toggles and removes', () => {
    const { add, update, toggleActive, remove } = useRefuahNames.getState();
    const a = add({ name: 'a', parentName: 'b', gender: 'm' }) as string;
    update(a, { name: 'רחל', parentName: 'לאה', gender: 'f' });
    toggleActive(a);
    expect(useRefuahNames.getState().entries[0]).toMatchObject({
      name: 'רחל',
      parentName: 'לאה',
      gender: 'f',
      active: false,
    });
    remove(a);
    expect(useRefuahNames.getState().entries).toEqual([]);
  });

  it('persists on-device only, under its own key', async () => {
    useRefuahNames.getState().add({ name: 'kept here', parentName: '', gender: 'm' });
    await new Promise((r) => setTimeout(r, 0));
    expect(await AsyncStorage.getItem(REFUAH_NAMES_STORAGE_KEY)).toContain('kept here');
  });
});
