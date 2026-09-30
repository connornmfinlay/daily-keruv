import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import BookScreen from '../../app/learn/[bookId]';
import SiddurServiceScreen from '../../app/siddur/[service]';
import { QuickTextSheet } from '../components/QuickTextSheet';
import { ReaderHeaderRight } from '../components/ReaderHeaderRight';
import { setLanguage } from '../i18n';
import { useTextStyle } from '../state/textStyle';

jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));
jest.mock('../components/siddur/SiddurReader', () => ({ SiddurReader: () => null }));
jest.mock('../components/learn/BookReader', () => ({ BookReader: () => null }));

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));

let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => {
  const { View } = jest.requireActual('react-native');
  return {
    ...jest.requireActual('expo-router'),
    router: { push: jest.fn() },
    useRouter: () => ({ push: jest.requireMock('expo-router').router.push }),
    usePathname: () => '/somewhere',
    useLocalSearchParams: () => mockParams,
    // Renders the header the screen asks for, as the stack would.
    Stack: { Screen: ({ options }: { options?: { headerRight?: () => unknown } }) => <View>{options?.headerRight?.() as never}</View> },
  };
});

const initial = useTextStyle.getState();

describe('quick text menu', () => {
  beforeEach(async () => {
    useTextStyle.setState(initial, true);
    mockParams = {};
    await setLanguage('en');
  });

  it('changes the siddur layout without touching Tanakh', async () => {
    await render(<ReaderHeaderRight context="siddur" />);
    await fireEvent.press(screen.getByTestId('aa-button'));
    await fireEvent.press(screen.getByTestId('quick-layout-heEnInstructions'));
    expect(useTextStyle.getState().layouts).toEqual({ siddur: 'heEnInstructions', tanakh: 'koren', books: 'koren' });
  });

  it('pads the sheet bottom by the safe-area inset', async () => {
    await render(<QuickTextSheet context="books" onClose={() => {}} />);
    const style = StyleSheet.flatten(screen.getByTestId('quick-text-sheet').props.style);
    expect(style.paddingBottom).toBeGreaterThanOrEqual(34);
  });

  it('offers Hebrew with English instructions only in the siddur', async () => {
    await render(<QuickTextSheet context="tanakh" onClose={() => {}} />);
    expect(screen.getByTestId('quick-layout-sideBySide')).toBeTruthy();
    expect(screen.queryByTestId('quick-layout-heEnInstructions')).toBeNull();
  });

  it('changes nikud and text size live, and links to the full settings', async () => {
    const onClose = jest.fn();
    await render(<QuickTextSheet context="books" onClose={onClose} />);
    await fireEvent(screen.getByTestId('quick-nikud'), 'valueChange', false);
    await fireEvent.press(screen.getByTestId('quick-font-larger'));
    expect(useTextStyle.getState()).toMatchObject({ nikud: false, fontScale: 1.1 });
    await fireEvent.press(screen.getByTestId('quick-more'));
    expect(onClose).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith('/text-style');
  });

  it('sets siddur instructions and kavanah notes, only in the siddur', async () => {
    await render(<QuickTextSheet context="siddur" onClose={() => {}} />);
    await fireEvent.press(screen.getByTestId('quick-instructions-basic'));
    await fireEvent(screen.getByTestId('quick-kavanah-notes'), 'valueChange', false);
    await fireEvent(screen.getByTestId('quick-action-markers'), 'valueChange', false);
    expect(useTextStyle.getState()).toMatchObject({ instructions: 'basic', kavanahNotes: false, actionMarkers: false });
  });

  it('leaves siddur instructions out of the other readers', async () => {
    await render(<QuickTextSheet context="books" onClose={() => {}} />);
    expect(screen.queryByTestId('quick-instructions-basic')).toBeNull();
    expect(screen.queryByTestId('quick-kavanah-notes')).toBeNull();
    expect(screen.queryByTestId('quick-action-markers')).toBeNull();
  });

  it('shows the Aa button and the settings cog in the siddur header', async () => {
    mockParams = { service: 'shacharit' };
    await render(<SiddurServiceScreen />);
    expect(screen.getByTestId('aa-button')).toBeTruthy();
    expect(screen.getByTestId('settings-button')).toBeTruthy();
  });

  it('shows the Aa button and the settings cog in the book header', async () => {
    mockParams = { bookId: 'tanakh' };
    await render(<BookScreen />);
    expect(screen.getByTestId('aa-button')).toBeTruthy();
    expect(screen.getByTestId('settings-button')).toBeTruthy();
  });
});
