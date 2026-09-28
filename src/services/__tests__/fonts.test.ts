import { createFontService, FONT_URLS, fontFileName, type FontDeps } from '../fonts';

function makeDeps() {
  const files = new Map<string, string>();
  const deps = {
    isRestNow: jest.fn(() => false),
    localUri: jest.fn(async (name: string) => files.get(name) ?? null),
    download: jest.fn(async (_url: string, name: string) => {
      const uri = `file:///fonts/${name}`;
      files.set(name, uri);
      return uri;
    }),
    remove: jest.fn(async (name: string) => {
      files.delete(name);
    }),
    loadFont: jest.fn(async (_family: string, _uri: string) => undefined),
  } satisfies FontDeps;
  return { deps, files };
}

describe('font service', () => {
  it('treats the bundled Frank Ruhl Libre as ready without any I/O', async () => {
    const { deps } = makeDeps();
    const svc = createFontService(deps);
    await expect(svc.ensureFont('frankRuhl')).resolves.toBe('ready');
    expect(deps.localUri).not.toHaveBeenCalled();
    expect(deps.download).not.toHaveBeenCalled();
  });

  it('downloads from the pinned URL, loads from the local file and keeps it', async () => {
    const { deps, files } = makeDeps();
    const svc = createFontService(deps);
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('ready');
    expect(deps.download).toHaveBeenCalledWith(FONT_URLS.davidLibre, 'DavidLibre_400Regular.ttf');
    expect(FONT_URLS.davidLibre).toMatch(/^https:\/\/cdn\.jsdelivr\.net\/npm\/@expo-google-fonts\/david-libre@\d/);
    expect(deps.loadFont).toHaveBeenCalledWith(
      'DavidLibre_400Regular',
      'file:///fonts/DavidLibre_400Regular.ttf',
    );
    expect(files.has('DavidLibre_400Regular.ttf')).toBe(true);
    expect(svc.isReady('davidLibre')).toBe(true);
    // Second call is served from memory.
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('ready');
    expect(deps.download).toHaveBeenCalledTimes(1);
    expect(deps.loadFont).toHaveBeenCalledTimes(1);
  });

  it('loads a previously saved font without downloading', async () => {
    const { deps, files } = makeDeps();
    files.set(fontFileName('notoSansHebrew'), 'file:///fonts/saved.ttf');
    const svc = createFontService(deps);
    await expect(svc.ensureFont('notoSansHebrew')).resolves.toBe('ready');
    expect(deps.download).not.toHaveBeenCalled();
    expect(deps.loadFont).toHaveBeenCalledWith('NotoSansHebrew_400Regular', 'file:///fonts/saved.ttf');
  });

  it('shares one download between concurrent calls', async () => {
    const { deps } = makeDeps();
    const svc = createFontService(deps);
    const [a, b] = await Promise.all([
      svc.ensureFont('notoSerifHebrew'),
      svc.ensureFont('notoSerifHebrew'),
    ]);
    expect([a, b]).toEqual(['ready', 'ready']);
    expect(deps.download).toHaveBeenCalledTimes(1);
  });

  it('reports failure and removes the partial file when the download fails, then retries later', async () => {
    const { deps } = makeDeps();
    deps.download.mockRejectedValueOnce(new Error('offline'));
    const svc = createFontService(deps);
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('failed');
    expect(deps.remove).toHaveBeenCalledWith('DavidLibre_400Regular.ttf');
    expect(deps.loadFont).not.toHaveBeenCalled();
    expect(svc.isReady('davidLibre')).toBe(false);
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('ready');
  });

  it('drops an unreadable saved file so it can be downloaded again', async () => {
    const { deps, files } = makeDeps();
    files.set(fontFileName('davidLibre'), 'file:///fonts/bad.ttf');
    deps.loadFont.mockRejectedValueOnce(new Error('bad font'));
    const svc = createFontService(deps);
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('failed');
    expect(files.has(fontFileName('davidLibre'))).toBe(false);
  });

  it('never downloads during a rest window, but still loads a saved font', async () => {
    const { deps, files } = makeDeps();
    deps.isRestNow.mockReturnValue(true);
    const svc = createFontService(deps);
    await expect(svc.ensureFont('davidLibre')).resolves.toBe('failed');
    expect(deps.download).not.toHaveBeenCalled();
    files.set(fontFileName('notoSansHebrew'), 'file:///fonts/saved.ttf');
    await expect(svc.ensureFont('notoSansHebrew')).resolves.toBe('ready');
    expect(deps.download).not.toHaveBeenCalled();
  });
});
