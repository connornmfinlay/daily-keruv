import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import RefuahNamesScreen from '../../app/refuah-names';
import { SiddurReader } from '../components/siddur/SiddurReader';
import { setLanguage } from '../i18n';
import { allRequests } from '../lib/siddur';
import fixture from '../lib/__tests__/fixtures/sefaria-sample-ashkenaz.json';
import { useRefuahNames } from '../state/refuahNames';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useTextStyle } from '../state/textStyle';

jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ ...jest.requireActual('expo-router'), useRouter: () => ({ push: mockPush }) }));

const version = (lang: string) => fixture.versions.find((v) => v.language === lang)!.text;
const FIXTURE = { he: version('he'), en: version('en') };
// The Metsudah Healing blessing as on Sefaria (Shacharit), trimmed.
const HEALING = {
  he: [
    '<b>רְפָאֵֽנוּ</b> יְהֹוָה וְנֵרָפֵא',
    '<small>מי שרוצה להתפלל על החולה יאמר כאן תחנה זו:</small>',
    '<small>יְהִי רָצוֹן מִלְּ֒פָנֶֽיךָ, רְפוּאַת הַגּוּף, לַחוֹלֶה (פלוני/פלונית) בֶּן/בַּת (פלונית) בְּתוֹךְ שְׁאָר חוֹלֵי יִשְׂרָאֵל:</small>',
    'כִּי אֵל מֶֽלֶךְ רוֹפֵא נֶאֱמָן וְרַחֲמָן אָֽתָּה:',
  ],
  en: [
    'Heal us, Adonoy',
    '<i>If you wish to pray for the recovery of a sick person, you may do so here.</i>',
    '<small>May it be Your will, healing for the body, for the ailing (<i>name</i>) son/daughter of (<i>mother’s name</i>) among the ailing of Israel.</small>',
    'because You are the Almighty',
  ],
};

const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => (ref.endsWith('Healing') ? { ref, ...HEALING } : { ref, ...FIXTURE })),
  stat: jest.fn(async () => ({ stored: allRequests('ashkenaz').length, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const JERUSALEM = {
  name: 'Jerusalem',
  latitude: 31.7781,
  longitude: 35.2354,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const ORDINARY = new Date('2026-10-20T06:00:00Z');
const initialNames = useRefuahNames.getState();
const initialStyle = useTextStyle.getState();

async function renderReader() {
  await render(<SiddurReader service="shacharit" now={ORDINARY} initialNumToRender={1000} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe('Refuah names', () => {
  beforeEach(async () => {
    useRefuahNames.setState(initialNames, true);
    useTextStyle.setState(initialStyle, true);
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    mockPush.mockClear();
    await setLanguage('en');
  });

  it('offers to add names in the Healing blessing while the list is empty', async () => {
    await renderReader();
    expect(screen.getByTestId('amidahHealing-3-en')).toBeTruthy(); // the source's request, as printed
    await fireEvent.press(screen.getByTestId('refuah-link-add'));
    expect(mockPush).toHaveBeenCalledWith('/refuah-names');
    expect(screen.queryByTestId('refuah-link-edit')).toBeNull();
  });

  it('adds a name on the screen and shows it filled into the Healing blessing', async () => {
    await render(<RefuahNamesScreen />);
    expect(screen.getByText(/mother's Hebrew name/)).toBeTruthy();
    expect(screen.getByText(/Names stay on this phone/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('refuah-add'));
    await fireEvent.changeText(screen.getByTestId('refuah-name'), 'רחל');
    await fireEvent.changeText(screen.getByTestId('refuah-parent'), 'לאה');
    await fireEvent.press(screen.getByTestId('refuah-gender-f'));
    await fireEvent.press(screen.getByTestId('refuah-save'));
    const [entry] = useRefuahNames.getState().entries;
    expect(entry).toMatchObject({ name: 'רחל', parentName: 'לאה', gender: 'f', active: true });
    expect(screen.getByText('רחל בת לאה')).toBeTruthy();
    await screen.unmount();

    await renderReader();
    const row = screen.getByTestId('amidahHealing-3-insert');
    expect(row).toHaveTextContent(/לַחוֹלָה רחל בַּת לאה בְּתוֹךְ/);
    expect(row).toHaveTextContent(/for the ailing רחל daughter of לאה among/);
    expect(row).toHaveTextContent(/Your names for healing/);
    expect(screen.getByTestId('refuah-link-edit')).toBeTruthy();
    expect(screen.queryByTestId('refuah-link-add')).toBeNull();
  });

  it('shows the placeholder again when the only name is switched off', async () => {
    const id = useRefuahNames.getState().add({ name: 'משה', parentName: 'שרה', gender: 'm' }) as string;
    await render(<RefuahNamesScreen />);
    await fireEvent(screen.getByTestId(`refuah-active-${id}`), 'valueChange', false);
    expect(useRefuahNames.getState().entries[0].active).toBe(false);
    await screen.unmount();
    await renderReader();
    expect(screen.queryByTestId('amidahHealing-3-insert')).toBeNull();
    expect(screen.getByTestId('refuah-link-add')).toBeTruthy();
  });

  it('requires a name', async () => {
    await render(<RefuahNamesScreen />);
    await fireEvent.press(screen.getByTestId('refuah-add'));
    await fireEvent.press(screen.getByTestId('refuah-save'));
    expect(screen.getByTestId('refuah-error')).toHaveTextContent('Please enter a name.');
    expect(useRefuahNames.getState().entries).toEqual([]);
  });
});
