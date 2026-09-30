import { fireEvent, render, screen } from '@testing-library/react-native';

import AboutScreen from '../../app/about';
import TextStyleScreen from '../../app/text-style';
import { setLanguage } from '../i18n';
import { ensureFont } from '../services/fonts';
import { useTextStyle } from '../state/textStyle';

jest.mock('../services/fonts', () => ({
  ensureFont: jest.fn(async (id: string) => (id === 'davidLibre' ? 'failed' : 'ready')),
}));

const initial = useTextStyle.getState();

describe('TextStyleScreen', () => {
  beforeEach(async () => {
    useTextStyle.setState(initial, true);
    await setLanguage('en');
  });

  it('previews Modeh Ani in both languages with the default Frank Ruhl font', async () => {
    await render(<TextStyleScreen />);
    const preview = screen.getByTestId('text-style-preview');
    expect(preview).toHaveTextContent(/מוֹדֶה אֲנִי לְפָנֶיךָ/);
    expect(preview).toHaveTextContent(/great is Your faithfulness/);
    expect(screen.getByText('מוֹדֶה אֲנִי לְפָנֶיךָ')).toHaveStyle({
      fontFamily: 'FrankRuhlLibre_400Regular',
      fontSize: 22,
    });
  });

  it('updates the store and the preview as options change', async () => {
    await render(<TextStyleScreen />);
    await fireEvent.press(screen.getByTestId('font-larger'));
    expect(useTextStyle.getState().fontScale).toBe(1.1);
    expect(screen.getByTestId('font-scale')).toHaveTextContent('110%');
    expect(screen.getByText('מוֹדֶה אֲנִי לְפָנֶיךָ')).toHaveStyle({ fontSize: 24 });

    await fireEvent(screen.getByTestId('nikud'), 'valueChange', false);
    expect(useTextStyle.getState().nikud).toBe(false);
    expect(screen.getByText('מודה אני לפניך')).toBeTruthy();

    await fireEvent.press(screen.getByTestId('layout-siddur-en'));
    expect(useTextStyle.getState().layouts).toEqual({ siddur: 'en', tanakh: 'koren', books: 'koren' });
    expect(screen.getByTestId('text-style-preview')).not.toHaveTextContent(/מודה אני לפניך/);

    await fireEvent.press(screen.getByTestId('english-font-sans'));
    await fireEvent.press(screen.getByTestId('line-spacing-airy'));
    await fireEvent(screen.getByTestId('kabbalistic-name'), 'valueChange', true);
    await fireEvent.press(screen.getByTestId('instructions-basic'));
    await fireEvent(screen.getByTestId('kavanah-notes'), 'valueChange', false);
    await fireEvent(screen.getByTestId('action-markers'), 'valueChange', false);
    expect(useTextStyle.getState()).toMatchObject({
      actionMarkers: false,
      englishFont: 'sans',
      lineSpacing: 'airy',
      kabbalisticName: true,
      instructions: 'basic',
      kavanahNotes: false,
    });
  });

  it('switches to Hebrew prayers with English instructions in the Hebrew UI', async () => {
    await setLanguage('he');
    await render(<TextStyleScreen />);
    await fireEvent.press(screen.getByTestId('layout-siddur-heEnInstructions'));
    expect(useTextStyle.getState().layouts.siddur).toBe('heEnInstructions');
    expect(screen.queryByTestId('layout-tanakh-heEnInstructions')).toBeNull();
    const preview = screen.getByTestId('text-style-preview');
    expect(preview).toHaveTextContent(/מוֹדֶה אֲנִי לְפָנֶיךָ/);
    expect(preview).toHaveTextContent(/On waking/);
    expect(preview).not.toHaveTextContent('great is Your faithfulness');
    expect(screen.getByText('On waking')).toHaveStyle({ writingDirection: 'ltr', textAlign: 'left' });
  });

  it('downloads a chosen font and falls back to Frank Ruhl if it fails', async () => {
    await render(<TextStyleScreen />);
    await fireEvent.press(screen.getByTestId('hebrew-font-notoSansHebrew'));
    expect(ensureFont).toHaveBeenCalledWith('notoSansHebrew');
    expect(await screen.findByText('מוֹדֶה אֲנִי לְפָנֶיךָ')).toHaveStyle({
      fontFamily: 'NotoSansHebrew_400Regular',
    });

    await fireEvent.press(screen.getByTestId('hebrew-font-davidLibre'));
    expect(await screen.findByTestId('font-status')).toHaveTextContent(/could not be downloaded/);
    expect(screen.getByText('מוֹדֶה אֲנִי לְפָנֶיךָ')).toHaveStyle({
      fontFamily: 'FrankRuhlLibre_400Regular',
    });
    expect(useTextStyle.getState().hebrewFont).toBe('davidLibre');
  });

  it('renders in Hebrew', async () => {
    await setLanguage('he');
    await render(<TextStyleScreen />);
    expect(screen.getByText('גופן עברי')).toBeTruthy();
    expect(screen.getByText('ניקוד קבלי של השם')).toBeTruthy();
  });
});

describe('AboutScreen', () => {
  beforeEach(async () => {
    await setLanguage('en');
  });

  it('shows the version and every required credit', async () => {
    await render(<AboutScreen />);
    expect(screen.getByTestId('about-version')).toHaveTextContent(/^Version \d/);
    expect(screen.getByTestId('credit-metsudah')).toHaveTextContent(/Avrohom Davis.*1981.*CC BY/);
    expect(screen.getByTestId('credit-edot')).toHaveTextContent(/Shaliehsaboo Edition \(CC0\)/);
    expect(screen.getByTestId('credit-edot')).toHaveTextContent(/Sefaria Community Translation \(CC0\)/);
    expect(screen.getByTestId('credit-wikisource')).toHaveTextContent(/CC BY-SA 4\.0/);
    expect(screen.getByTestId('credit-hebcal')).toHaveTextContent(/GPL-2\.0/);
    expect(screen.getByTestId('credit-fonts')).toHaveTextContent(/Open Font License/);
    expect(screen.getByTestId('credit-sefaria')).toBeTruthy();
  });

  it('renders in Hebrew', async () => {
    await setLanguage('he');
    await render(<AboutScreen />);
    expect(screen.getByText('מקורות ורישיונות')).toBeTruthy();
    expect(screen.getByTestId('credit-hebcal')).toHaveTextContent(/GPL-2\.0/);
  });
});
