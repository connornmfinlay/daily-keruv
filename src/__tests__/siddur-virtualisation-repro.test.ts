/**
 * Task 101: why the virtualised siddur list moved by itself. This drives RN's own
 * ListMetricsAggregator the way VirtualizedList does (onLayout per cell) and computes a spacer
 * exactly as VirtualizedList.render does: `last.offset + last.length - first.offset`.
 */
import { CellRenderMask } from '@react-native/virtualized-lists/Lists/CellRenderMask';
import ListMetricsAggregator from '@react-native/virtualized-lists/Lists/ListMetricsAggregator';
import { computeWindowedRenderLimits } from '@react-native/virtualized-lists/Lists/VirtualizeUtils';

type Data = { key: string }[];
const data: Data = Array.from({ length: 60 }, (_, i) => ({ key: `row-${i}` }));
const props = {
  data,
  getItem: (d: Data, i: number) => d[i],
  getItemCount: (d: Data) => d.length,
  keyExtractor: (item: { key: string }) => item.key,
};
const orientation = { horizontal: false, rtl: false };

/** Siddur-like rows: short instructions next to long blessings. */
const heightOf = (i: number) => (i % 3 === 0 ? 24 : i % 3 === 1 ? 180 : 420);

function measure(m: ListMetricsAggregator, from: number, to: number, top: number) {
  let y = top;
  for (let i = from; i <= to; i++) {
    m.notifyCellLayout({
      cellIndex: i,
      cellKey: data[i].key,
      orientation,
      layout: { x: 0, y, width: 400, height: heightOf(i) },
    });
    y += heightOf(i);
  }
  return y;
}

/** The spacer VirtualizedList renders for the unmounted cells first..last. */
const spacer = (m: ListMetricsAggregator, first: number, last: number) => {
  const a = m.getCellMetricsApprox(first, props);
  const b = m.getCellMetricsApprox(last, props);
  return b.offset + b.length - a.offset;
};

describe('VirtualizedList spacer above the viewport (RN 0.88)', () => {
  it('changes height when cells below the viewport are measured', () => {
    const m = new ListMetricsAggregator();
    // The first screen is measured, then a fast scroll moves the render window past cells
    // 12..19, which are never rendered, and the window 20..30 is measured where it lands.
    const end = measure(m, 0, 11, 0);
    measure(m, 20, 30, end + 8 * 200);
    const before = spacer(m, 12, 19);
    // The reader holds still; the next batches below the viewport render and measure.
    measure(m, 31, 36, 99999);
    const after = spacer(m, 12, 19);
    // The spacer is above the viewport, so the text under the finger moves by the difference.
    expect(after).not.toBe(before);
  });

  it('changes even when only the first spacer cell is unmeasured (offset = average x index)', () => {
    const m = new ListMetricsAggregator();
    measure(m, 0, 10, 0);
    measure(m, 12, 30, 5000);
    const before = spacer(m, 11, 15);
    measure(m, 31, 33, 99999);
    expect(spacer(m, 11, 15)).not.toBe(before);
  });
});

describe('VirtualizedList render window with a still finger (RN 0.88)', () => {
  /**
   * One commit as VirtualizedList makes it: render the window, the initial rows and the closest
   * sticky header, size the spacers from the metrics so far, lay out, report every mounted cell.
   * Returns the height of the spacer directly above the window.
   */
  function commit(
    m: ListMetricsAggregator,
    win: { first: number; last: number },
    rows: { key: string }[],
    height: (i: number) => number,
    isHeader: (i: number) => boolean,
  ) {
    const p = { ...props, data: rows };
    const mask = new CellRenderMask(rows.length);
    mask.addCells(win);
    mask.addCells({ first: 0, last: 11 });
    const sticky = [...Array(win.first).keys()].filter(isHeader).pop();
    if (sticky !== undefined) mask.addCells({ first: sticky, last: sticky });
    const regions = mask.enumerateRegions();
    const tail = regions[regions.length - 1]?.isSpacer ? regions[regions.length - 1] : null;
    const sizes = regions.map((r) => {
      if (!r.isSpacer) return 0;
      const last =
        r === tail ? Math.min(Math.max(r.first - 1, m.getHighestMeasuredCellIndex()), r.last) : r.last;
      const a = m.getCellMetricsApprox(r.first, p);
      const b = m.getCellMetricsApprox(last, p);
      return b.offset + b.length - a.offset;
    });
    let y = 50; // list header
    let lead = 0;
    regions.forEach((r, k) => {
      if (r.isSpacer) {
        y += sizes[k];
        if (r.last === win.first - 1) lead = sizes[k];
        return;
      }
      for (let i = r.first; i <= r.last; i++) {
        m.notifyCellLayout({
          cellIndex: i,
          cellKey: rows[i].key,
          orientation,
          layout: { x: 0, y, width: 400, height: height(i) },
        });
        y += height(i);
      }
    });
    m.notifyListContentLayout({ orientation, layout: { width: 400, height: y } });
    return lead;
  }

  it('flips between two windows forever, resizing the spacer above the viewport', () => {
    // A siddur-like list: a section header every 3 cells, rows from one line to a long blessing.
    let seed = 22;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const rows = Array.from({ length: 120 }, (_, i) => ({ key: `cell-${i}` }));
    const isHeader = (i: number) => i % 3 === 0;
    rnd(); // (the search that found this case drew the section size first)
    const heights = rows.map((_, i) => (isHeader(i) ? 50 : 20 + Math.floor(rnd() ** 3 * 1200)));
    const m = new ListMetricsAggregator();
    const p = { ...props, data: rows };
    commit(m, { first: 0, last: 11 }, rows, (i) => heights[i], isHeader);
    // The finger holds still at one offset; only layout events drive the list from here.
    const still = { dt: 16, offset: 24741, velocity: 0, visibleLength: 800, zoomScale: 1 };
    let win = { first: 43, last: 48 };
    const seen: string[] = [];
    const leads: number[] = [];
    for (let k = 0; k < 40; k++) {
      leads.push(commit(m, win, rows, (i) => heights[i], isHeader));
      win = computeWindowedRenderLimits(p, 6, 11, win, m, still);
      seen.push(`${win.first}-${win.last}`);
    }
    // It never settles: the same two windows alternate, and so does the spacer above them.
    expect(new Set(seen.slice(-8)).size).toBe(2);
    expect(new Set(leads.slice(-8)).size).toBeGreaterThan(1);
  });
});
