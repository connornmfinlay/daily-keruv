import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_TEXT_STYLE, migrateTextStyle, TEXT_STYLE_STORAGE_KEY, useTextStyle } from '../textStyle';

const initial = useTextStyle.getState();

beforeEach(async () => {
  useTextStyle.setState(initial, true);
  await AsyncStorage.clear();
});

describe('text style store', () => {
  it('has the documented defaults', () => {
    const s = useTextStyle.getState();
    expect(s.hebrewFont).toBe('frankRuhl');
    expect(s.englishFont).toBe('serif');
    expect(s.fontScale).toBe(1);
    expect(s.lineSpacing).toBe('normal');
    expect(s.layouts).toEqual({ siddur: 'koren', tanakh: 'koren', books: 'koren' });
    expect(s.nikud).toBe(true);
    expect(s.kabbalisticName).toBe(false);
  });

  it('sets every option', () => {
    const s = useTextStyle.getState();
    s.setHebrewFont('notoSansHebrew');
    s.setEnglishFont('sans');
    s.setFontScale(1.3);
    s.setLineSpacing('airy');
    s.setLayout('tanakh', 'interlinear');
    s.setNikud(false);
    s.setKabbalisticName(true);
    const next = useTextStyle.getState();
    expect(next).toMatchObject({
      hebrewFont: 'notoSansHebrew',
      englishFont: 'sans',
      fontScale: 1.3,
      lineSpacing: 'airy',
      layouts: { siddur: 'koren', tanakh: 'interlinear', books: 'koren' },
      nikud: false,
      kabbalisticName: true,
    });
  });

  it('clamps and rounds the font scale', () => {
    useTextStyle.getState().setFontScale(5);
    expect(useTextStyle.getState().fontScale).toBe(1.8);
    useTextStyle.getState().setFontScale(0.1);
    expect(useTextStyle.getState().fontScale).toBe(0.8);
    useTextStyle.getState().setFontScale(0.9 + 0.1 + 0.1);
    expect(useTextStyle.getState().fontScale).toBe(1.1);
  });

  it.each(['sideBySide', 'heEnInstructions'] as const)('persists the %s layout', async (layout) => {
    useTextStyle.getState().setLayout('siddur', layout);
    await new Promise((r) => setTimeout(r, 0));
    const saved = JSON.parse((await AsyncStorage.getItem(TEXT_STYLE_STORAGE_KEY)) ?? '{}').state;
    expect(saved).toEqual({ ...DEFAULT_TEXT_STYLE, layouts: { ...DEFAULT_TEXT_STYLE.layouts, siddur: layout } });
  });

  it('rehydrates from AsyncStorage', async () => {
    await AsyncStorage.setItem(
      TEXT_STYLE_STORAGE_KEY,
      JSON.stringify({ state: { hebrewFont: 'davidLibre', nikud: false }, version: 0 }),
    );
    await useTextStyle.persist.rehydrate();
    expect(useTextStyle.getState().hebrewFont).toBe('davidLibre');
    expect(useTextStyle.getState().nikud).toBe(false);
    expect(useTextStyle.getState().layouts.siddur).toBe('koren');
  });

  it('migrates the old single layout into every reader', async () => {
    await AsyncStorage.setItem(
      TEXT_STYLE_STORAGE_KEY,
      JSON.stringify({ state: { layout: 'sideBySide', nikud: false, fontScale: 1.2 }, version: 0 }),
    );
    await useTextStyle.persist.rehydrate();
    const s = useTextStyle.getState();
    expect(s.layouts).toEqual({ siddur: 'sideBySide', tanakh: 'sideBySide', books: 'sideBySide' });
    expect(s).toMatchObject({ nikud: false, fontScale: 1.2 });
    expect('layout' in s).toBe(false);
  });

  it('keeps stored per-reader layouts as they are', () => {
    const layouts = { siddur: 'he', tanakh: 'sideBySide', books: 'en' };
    expect(migrateTextStyle({ layouts }, 1).layouts).toEqual(layouts);
  });

  it('gives v1 prefs the default instructions and kavanah notes', async () => {
    const layouts = { siddur: 'he', tanakh: 'koren', books: 'en' };
    await AsyncStorage.setItem(
      TEXT_STYLE_STORAGE_KEY,
      JSON.stringify({ state: { ...DEFAULT_TEXT_STYLE, layouts, instructions: undefined, kavanahNotes: undefined, nikud: false }, version: 1 }),
    );
    await useTextStyle.persist.rehydrate();
    const s = useTextStyle.getState();
    expect(s).toMatchObject({ instructions: 'full', kavanahNotes: true, nikud: false, layouts });
    expect(migrateTextStyle({ layouts, nikud: false }, 1)).toEqual({ ...DEFAULT_TEXT_STYLE, layouts, nikud: false });
  });

  it('keeps stored v2 instructions and kavanah notes, and turns action markers on', () => {
    const { actionMarkers: _, ...v2 } = { ...DEFAULT_TEXT_STYLE, instructions: 'basic', kavanahNotes: false };
    expect(migrateTextStyle(v2, 2)).toEqual({ ...v2, actionMarkers: true });
  });

  it('gives v2 prefs action markers on when rehydrated', async () => {
    const { actionMarkers: _, ...v2 } = { ...DEFAULT_TEXT_STYLE, nikud: false };
    await AsyncStorage.setItem(TEXT_STYLE_STORAGE_KEY, JSON.stringify({ state: v2, version: 2 }));
    await useTextStyle.persist.rehydrate();
    expect(useTextStyle.getState()).toMatchObject({ actionMarkers: true, nikud: false });
  });

  it('keeps stored v3 action markers off', () => {
    const v3 = { ...DEFAULT_TEXT_STYLE, actionMarkers: false };
    expect(migrateTextStyle(v3, 3)).toEqual(v3);
  });

  it('persists instructions and kavanah notes', async () => {
    useTextStyle.getState().setInstructions('basic');
    useTextStyle.getState().setKavanahNotes(false);
    useTextStyle.getState().setActionMarkers(false);
    await new Promise((r) => setTimeout(r, 0));
    const saved = JSON.parse((await AsyncStorage.getItem(TEXT_STYLE_STORAGE_KEY)) ?? '{}');
    expect(saved.version).toBe(3);
    expect(saved.state).toMatchObject({ instructions: 'basic', kavanahNotes: false, actionMarkers: false });
  });
});
