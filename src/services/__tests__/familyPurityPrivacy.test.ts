/// <reference types="node" />
import fs from 'fs';
import path from 'path';

import { mergeLogs, type SyncEvent } from '../../lib/streakSync';

// The partner / Supabase sync must not be able to reach the private family purity data. Walk every
// relative import reachable from the sync code and make sure none of it touches the store.
const SRC = path.resolve(__dirname, '../..');
const ENTRY_POINTS = ['services/partnerSync.ts', 'state/partner.ts', 'lib/streakSync.ts'];
const FORBIDDEN = [/familyPurity/i, /expo-secure-store/, /expo-local-authentication/, /\bfp\./];

function resolveImport(from: string, spec: string): string | null {
  const base = path.resolve(path.dirname(from), spec);
  for (const candidate of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function reachable(entries: string[]): Map<string, string> {
  const seen = new Map<string, string>();
  const queue = entries.map((e) => path.join(SRC, e));
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    const source = fs.readFileSync(file, 'utf8');
    seen.set(file, source);
    for (const m of source.matchAll(/(?:from|import)\s+['"](\.[^'"]+)['"]/g)) {
      const next = resolveImport(file, m[1]);
      if (next && /\.tsx?$/.test(next)) queue.push(next);
    }
  }
  return seen;
}

describe('family purity data stays out of the partner sync', () => {
  const graph = reachable(ENTRY_POINTS);

  it('walks a real import graph', () => {
    const names = [...graph.keys()].map((f) => path.relative(SRC, f));
    expect(names).toEqual(expect.arrayContaining(['services/partnerSync.ts', 'state/partner.ts', 'state/streak.ts']));
  });

  it('never imports, mentions or reads the helper store or its key prefix', () => {
    const offenders: string[] = [];
    for (const [file, source] of graph) {
      // Comments may name the rule; look at code lines only.
      const code = source
        .split('\n')
        .filter((l) => !/^\s*(\/\/|\/?\*)/.test(l))
        .join('\n');
      // The "we are married" flag itself lives in ordinary settings; only that file may declare it.
      const checked = file.endsWith(path.join('state', 'settings.ts'))
        ? code.replace(/[sS]etFamilyPurityEnabled|familyPurityEnabled/g, '')
        : code;
      if (FORBIDDEN.some((re) => re.test(checked))) offenders.push(path.relative(SRC, file));
    }
    expect(offenders).toEqual([]);
  });

  it('syncs only streak events: the payload shape has no helper fields', () => {
    const event: SyncEvent = {
      clientId: 'c1',
      author: 'u1',
      kind: 'dayCompleted',
      day: '2026-10-05',
      windowId: null,
      createdAt: '2026-10-05T10:00:00.000Z',
    };
    const [merged] = mergeLogs([event], []);
    expect(Object.keys(merged).sort()).toEqual(['author', 'clientId', 'createdAt', 'day', 'kind', 'windowId']);
  });
});
