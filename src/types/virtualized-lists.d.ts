// Minimal types for the RN list internals (Flow sources, no .d.ts) used by
// siddur-virtualisation-repro.test.ts.
type CellMetricProps = {
  data: unknown;
  getItem: (data: never, index: number) => unknown;
  getItemCount: (data: never) => number;
  keyExtractor?: (item: never, index: number) => string;
};
type CellMetrics = { index: number; length: number; offset: number; isMounted: boolean };
type Orientation = { horizontal: boolean; rtl: boolean };
type Region = { first: number; last: number; isSpacer: boolean };

declare module '@react-native/virtualized-lists/Lists/ListMetricsAggregator' {
  export default class ListMetricsAggregator {
    notifyCellLayout(args: {
      cellIndex: number;
      cellKey: string;
      orientation: Orientation;
      layout: { x: number; y: number; width: number; height: number };
    }): boolean;
    notifyListContentLayout(args: { orientation: Orientation; layout: { width: number; height: number } }): void;
    getCellMetricsApprox(index: number, props: CellMetricProps): CellMetrics;
    getHighestMeasuredCellIndex(): number;
  }
}

declare module '@react-native/virtualized-lists/Lists/CellRenderMask' {
  export class CellRenderMask {
    constructor(numCells: number);
    addCells(cells: { first: number; last: number }): void;
    enumerateRegions(): Region[];
  }
}

declare module '@react-native/virtualized-lists/Lists/VirtualizeUtils' {
  import type ListMetricsAggregator from '@react-native/virtualized-lists/Lists/ListMetricsAggregator';
  export function computeWindowedRenderLimits(
    props: CellMetricProps,
    maxToRenderPerBatch: number,
    windowSize: number,
    prev: { first: number; last: number },
    listMetrics: ListMetricsAggregator,
    scrollMetrics: { dt: number; offset: number; velocity: number; visibleLength: number; zoomScale: number },
  ): { first: number; last: number };
}
