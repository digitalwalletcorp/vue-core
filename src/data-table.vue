<!--
データテーブル
以下の要素を描画する
・テーブルヘッダ
・ページネーション
・総件数
・表示件数
・ダウンロードボタン
・全件ダウンロードボタン
以下の機能を提供する
・行クリックによる行選択
・カーソルキーでの選択行移動
・ヘッダクリックによるソート
・ヘッダ列幅変更
・行のドラッグによる並べ替え

一覧のデータ部(tbody内のコンテンツ)は利用者が定義する
-->
<template>
  <section
    class="dwui-data-table"
    :class="{ 'dwui-selectable': settings.selectable, 'dwui-reorderable': settings.reorderable, 'dwui-table-layout-fixed': settings.tableLayout === 'fixed', 'dwui-outer-height': hasOuterHeight }"
    :style="outerStyle"
  >
    <DataTableControls
      v-if="settings.controls === 'both' || settings.controls === 'top'"
      v-bind="controlProps"
      :pagination="settings.pagination === 'both' || settings.pagination === 'top'"
      @emit:change-page="emit('emit:changePage', $event)"
      @emit:change-limit="emit('emit:changeLimit', $event)"
      @emit:download-page="onDownloadPage"
      @emit:download-all="onDownloadAll"
    />
    <div
      ref="refContent"
      class="dwui-data-table-content"
      :class="{ 'dwui-loading': props.loading }"
      :style="contentStyle"
      tabindex="-1"
      @keydown="onKeyDown"
    >
      <table
        :class="settings.tableClass"
        :style="[tableSizeStyle, settings.tableStyle]"
      >
        <thead
          v-if="headers.length"
          ref="refThead"
        >
          <tr>
            <th
              v-for="(header, index) in innerHeaders"
              :key="header.id"
              :rowspan="header.rowspan"
              :colspan="header.colspan"
              :title="header.title && resolveLabel(header.title)"
              :class="{ 'dwui-wrap': wrapsHeader(header) }"
              :style="headerStyle(header)"
              :aria-sort="ariaSort(header.id)"
              scope="col"
            >
              <div class="dwui-data-table-header">
                <span
                  class="dwui-data-table-sort"
                  :role="canSort ? 'button' : undefined"
                  :tabindex="canSort ? 0 : undefined"
                  @click="onClickSort(header)"
                  @keydown.enter.prevent="onClickSort(header)"
                  @keydown.space.prevent="onClickSort(header)"
                >
                  <SvgPointingTriangle
                    v-if="caretDirection(header.id)"
                    :direction="caretDirection(header.id)"
                    size="0.7em"
                  />
                  <span
                    v-if="header.html"
                    class="dwui-data-table-label"
                    v-html="resolveLabel(header.label)"
                  />
                  <span
                    v-else
                    class="dwui-data-table-label"
                  >
                    {{ resolveLabel(header.label) }}
                  </span>
                </span>
              </div>
              <div
                v-if="settings.resizable && index < innerHeaders.length - 1"
                class="dwui-data-table-resizer"
                @pointerdown="onResizeStart($event, index)"
                @pointermove="onResizing"
                @pointerup="onResizeEnd"
                @pointercancel="onResizeEnd"
              />
            </th>
          </tr>
        </thead>
        <tbody
          ref="refTbody"
          @dragstart="onDragStart"
          @dragover="onDragOver"
          @dragleave="onDragLeave"
          @drop="onDrop"
          @dragend="onDragEnd"
        >
          <template v-if="!props.loading">
            <slot
              :rows="rows"
              :click-row="clickRow"
              :dblclick-row="dblclickRow"
              :row-number="rowNumber"
              :selected-index="selectedIndex"
            />
            <tr
              v-if="props.dataList.length === 0 && settings.showNoData"
              class="dwui-data-table-no-data"
            >
              <td :colspan="totalColSize">
                {{ labels.noData }}
              </td>
            </tr>
          </template>
          <tr
            v-else
            class="dwui-data-table-loading"
          >
            <td :colspan="totalColSize">
              <div class="dwui-data-table-loading-content">
                <slot name="loading">
                  <div class="dwui-data-table-loading-spinner" />
                </slot>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <DataTableControls
      v-if="settings.controls === 'both' || settings.controls === 'bottom'"
      v-bind="controlProps"
      :pagination="settings.pagination === 'both' || settings.pagination === 'bottom'"
      @emit:change-page="emit('emit:changePage', $event)"
      @emit:change-limit="emit('emit:changeLimit', $event)"
      @emit:download-page="onDownloadPage"
      @emit:download-all="onDownloadAll"
    />
  </section>
</template>

<script setup lang="ts" generic="T">
import { computed, inject, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { ClassValue, StyleValue } from 'vue';
import { SvgPointingTriangle } from '@digitalwalletcorp/vue-svg-icons';
import DataTableControls from '@/internal/data-table-controls.vue';
import { compareValues, getValueByPath, stringifyValue } from '@/helpers/data-table';
import { useLabelResolver } from '@/helpers/label';
import { showWarningDialog } from '@/helpers/modal-dialog';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { DataTableOptions, VueCoreMessageKey } from '@/helpers/vue-core-options';
import type { DataTableControlsPlacement, DataTableHeader, DataTableLabels, DataTableLayout, DataTableResolvedLabels, DataTableSortContext, DataTableSortMode } from '@/helpers/data-table';

/**
 * DataTable の props
 */
export interface Props<T = unknown> {
  /** 表示している行のデータ。スロットで描画する行と同じ順に並んでいること */
  dataList: T[];
  /** ヘッダ。id は一意であること。未指定または空のときはヘッダを描画しない */
  headers?: DataTableHeader<T>[];
  /** 読み込み中。true の間は行を描画せず読み込み中の表示を出す */
  loading?: boolean;
  /** 総件数。未指定なら dataList の件数 */
  totalCount?: number;
  /** 現在ページ(1起点) */
  current?: number;
  /** 1ページあたりの表示件数 */
  limit?: number;
  /** 1ページあたりの表示件数の上限 */
  maxLimit?: number;
  /** ページネーションに並べるページ番号の最大数 */
  maxPagination?: number;
  /** 行をクリックで選択できるか */
  selectable?: boolean;
  /** コントロールを出す位置 */
  controls?: DataTableControlsPlacement;
  /** ページネーションを出す位置。controls が無い側には出ない */
  pagination?: DataTableControlsPlacement;
  /** ページダウンロードボタンを表示するか */
  showDownloadPage?: boolean;
  /** 全件ダウンロードボタンを表示するか */
  showDownloadAll?: boolean;
  /** 総件数を表示するか */
  showTotal?: boolean;
  /** 1ページあたりの表示件数の入力を表示するか */
  showLimit?: boolean;
  /** ページネーションにページ番号の選択を表示するか */
  showPageSelect?: boolean;
  /** dataList が空のときにデータが無い旨の行を表示するか */
  showNoData?: boolean;
  /** ヘッダの境界のドラッグで列幅を変えられるか */
  resizable?: boolean;
  /** ヘッダのクリックでソートできるか */
  sortable?: boolean;
  /** ソートの方式。未指定なら remote */
  sortMode?: DataTableSortMode;
  /** 行のドラッグで並べ替えられるか。true の間は sortable の指定に関わらずソートできない */
  reorderable?: boolean;
  /** 列幅の決め方。未指定なら auto */
  tableLayout?: DataTableLayout;
  /**
   * 外枠の幅。外枠はコントロールとテーブルを合わせた全体を指す。数値は px。
   * ルート要素のスタイルは style 属性でも指定できるが、幅・高さの指定場所が分散しないよう、外枠の寸法は props で受ける
   */
  outerWidth?: string | number;
  /** 外枠の最小幅。数値は px */
  outerMinWidth?: string | number;
  /** 外枠の最大幅。数値は px */
  outerMaxWidth?: string | number;
  /** 外枠の高さ。数値は px。テーブルはコントロールを除いた残りの高さに収まり、行が収まらなければスクロールする */
  outerHeight?: string | number;
  /** 外枠の最小の高さ。数値は px */
  outerMinHeight?: string | number;
  /** 外枠の最大の高さ。数値は px */
  outerMaxHeight?: string | number;
  /** テーブルの幅。数値は px。外枠の幅の指定が無ければ外枠も同じ幅になる。外枠に収まらなければテーブルがスクロールする */
  tableWidth?: string | number;
  /** テーブルの最小幅。数値は px。外枠に収まらなければテーブルがスクロールする */
  tableMinWidth?: string | number;
  /** テーブルの最大幅。数値は px。外枠の幅の指定が無ければ外枠も同じ幅までになる */
  tableMaxWidth?: string | number;
  /** テーブルを表示する領域の高さ。数値は px。行が収まらなければスクロールする。外枠の高さの指定があるときは使わない */
  tableHeight?: string | number;
  /** テーブルを表示する領域の最小の高さ。数値は px。外枠の高さの指定があるときは使わない */
  tableMinHeight?: string | number;
  /** テーブルを表示する領域の最大の高さ。数値は px。外枠の高さの指定があるときは使わない */
  tableMaxHeight?: string | number;
  /** table に付ける class */
  tableClass?: ClassValue;
  /** table に付ける style */
  tableStyle?: StyleValue;
  /** 表示する文言。未指定の項目は英語 */
  labels?: DataTableLabels;
  /** 総件数の整形。未指定なら en-US の桁区切り。SSR とクライアントで同じ文字列を返すこと */
  formatTotalCount?: (count: number) => string;
}

/**
 * DataTable が発行するイベント
 */
export interface Emits<T = unknown> {
  /** 選択が変わった。クリックでの選択・解除、カーソルキーでの移動、読み込み完了時の解除で発行する。解除は undefined と -1 */
  (e: 'emit:selectRow', value: T | undefined, index: number): void;
  /** ソートの条件が変わった。sortMode に関わらず発行する */
  (e: 'emit:changeSort', context: DataTableSortContext): void;
  /** 行がドラッグで移動された。from は移動前、to は移動後の、dataList でのインデックス。dataList は利用側で並べ替える */
  (e: 'emit:reorder', from: number, to: number): void;
  (e: 'emit:updateHeader', headers: DataTableHeader<T>[]): void;
  (e: 'emit:dblclickRow', value: T, index: number): void;
  (e: 'emit:changeLimit', limit: number): void;
  (e: 'emit:changePage', page: number): void;
  (e: 'emit:downloadPage'): void;
  (e: 'emit:downloadAll'): void;
}

/**
 * DataTable のスロット
 */
export interface Slots<T = unknown> {
  /** 行。tr を rows と同じ順に並べ、tr の click で clickRow(row, index) を呼ぶ */
  default?(props: {
    /** 表示する行。sortMode が page のときはソートした順、それ以外は dataList そのもの */
    rows: T[];
    /** 行を選択する。選択している行なら選択を解除する */
    clickRow: (row: T, index: number) => void;
    /** 行を選択してダブルクリックを通知する */
    dblclickRow: (row: T, index: number) => void;
    /** 行のインデックスから、ページをまたいだ1起点の行番号を返す */
    rowNumber: (index: number) => number;
    /** 選択している行のインデックス。選択していなければ -1 */
    selectedIndex: number;
  }): unknown;
  /** 読み込み中の表示。未指定なら既定のスピナー */
  loading?(): unknown;
}

// 設定の props は未指定を undefined のまま受け、vueCoreOptionsKey の値とライブラリ既定で埋める(boolean が false にならないよう既定を明示する)
const props = withDefaults(defineProps<Props<T>>(), {
  loading: false,
  totalCount: undefined,
  current: 1,
  limit: 100,
  maxLimit: undefined,
  maxPagination: undefined,
  selectable: undefined,
  controls: undefined,
  pagination: undefined,
  showDownloadPage: undefined,
  showDownloadAll: undefined,
  showTotal: undefined,
  showLimit: undefined,
  showPageSelect: undefined,
  showNoData: undefined,
  resizable: undefined,
  sortable: undefined,
  sortMode: undefined,
  reorderable: undefined,
  tableLayout: undefined,
  formatTotalCount: undefined,
  outerWidth: undefined,
  outerMinWidth: undefined,
  outerMaxWidth: undefined,
  outerHeight: undefined,
  outerMinHeight: undefined,
  outerMaxHeight: undefined,
  tableWidth: undefined,
  tableMinWidth: undefined,
  tableMaxWidth: undefined,
  tableHeight: undefined,
  tableMinHeight: undefined,
  tableMaxHeight: undefined,
  tableClass: undefined,
  tableStyle: undefined,
  labels: undefined
});

const emit = defineEmits<Emits<T>>();

defineSlots<Slots<T>>();

const appOptions = inject(vueCoreOptionsKey, {});
const { resolveLabel, resolveLibraryText } = useLabelResolver();

const refContent = ref<HTMLDivElement>();
const refThead = ref<HTMLTableSectionElement>();
const refTbody = ref<HTMLTableSectionElement>();

/** 列幅の変更で決めた幅(px)。id をキーにする */
const widths = ref<Record<string, number>>({});
/** ソートしているヘッダの id */
const sortKey = ref('');
/** 降順でソートしているか */
const descending = ref(false);
/** 列幅の変更中の、対象の表示位置とポインタの X 座標 */
const resizing = ref<{ index: number; x: number }>();
/** ドラッグしている行のインデックス。ドラッグしていなければ -1 */
const dragFrom = ref(-1);
/** ドラッグしている行を差し込む位置(0 から行数まで)。差し込める位置にポインタが無ければ -1 */
const dropPosition = ref(-1);

let rowObserver: MutationObserver | undefined;

const headers = computed((): DataTableHeader<T>[] => props.headers ?? []);

/** 列幅の変更を反映したヘッダ */
const innerHeaders = computed((): DataTableHeader<T>[] => {
  return headers.value.map(header => widths.value[header.id] == null ? header : { ...header, width: widths.value[header.id] });
});

/** 設定のライブラリ既定。labels は項目ごとに合わせるため別に持つ */
const DEFAULT_SETTINGS: Omit<DataTableOptions, 'labels'> = {
  maxLimit: 9999,
  maxPagination: 7,
  selectable: true,
  controls: 'both',
  pagination: 'both',
  showDownloadPage: true,
  showDownloadAll: true,
  showTotal: true,
  showLimit: true,
  showPageSelect: false,
  showNoData: true,
  resizable: true,
  sortable: true,
  sortMode: 'remote',
  reorderable: false,
  tableLayout: 'auto',
  outerWidth: undefined,
  outerMinWidth: undefined,
  outerMaxWidth: undefined,
  outerHeight: undefined,
  outerMinHeight: undefined,
  outerMaxHeight: undefined,
  tableWidth: undefined,
  tableMinWidth: undefined,
  tableMaxWidth: undefined,
  tableHeight: undefined,
  tableMinHeight: undefined,
  tableMaxHeight: undefined,
  tableClass: undefined,
  tableStyle: undefined,
  formatTotalCount: undefined
};

type SizeSettingKey = `${'outer' | 'table'}${'' | 'Min' | 'Max'}${'Width' | 'Height'}`;
type OptionalSettingKey = SizeSettingKey | 'tableClass' | 'tableStyle' | 'formatTotalCount';
type DataTableSettings = Required<Omit<DataTableOptions, 'labels' | OptionalSettingKey>> & Pick<DataTableOptions, OptionalSettingKey>;

/** 設定。props、vueCoreOptionsKey の dataTable、ライブラリ既定の順に、指定のあるものを使う */
const settings = computed((): DataTableSettings => {
  const resolved = { ...DEFAULT_SETTINGS } as DataTableSettings;
  for (const source of [appOptions.dataTable ?? {}, props]) {
    for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof typeof DEFAULT_SETTINGS)[]) {
      if (source[key] !== undefined) {
        Object.assign(resolved, { [key]: source[key] });
      }
    }
  }
  return resolved;
});

/** ソートできるか。並べ替えができる間は、行の順序を利用側が決めるためソートできない */
const canSort = computed((): boolean => settings.value.sortable && !settings.value.reorderable);

/** 文言の項目と、ライブラリの文言のキーの対応 */
const LABEL_MESSAGE_KEYS: Record<keyof DataTableLabels, VueCoreMessageKey> = {
  totalCount: 'dwui.data-table.total-count',
  totalUnit: 'dwui.data-table.total-unit',
  limit: 'dwui.data-table.limit',
  noData: 'dwui.data-table.no-data',
  pageNumber: 'dwui.data-table.page-number',
  downloadPage: 'dwui.data-table.download-page',
  downloadAll: 'dwui.data-table.download-all',
  firstPage: 'dwui.data-table.first-page',
  previousPage: 'dwui.data-table.previous-page',
  previousPages: 'dwui.data-table.previous-pages',
  nextPages: 'dwui.data-table.next-pages',
  nextPage: 'dwui.data-table.next-page',
  lastPage: 'dwui.data-table.last-page'
};

/** 表示する文言。props、vueCoreOptionsKey の dataTable、アプリの翻訳、英語の既定の順に、指定のあるものを使う */
const labels = computed((): DataTableResolvedLabels => {
  const resolved = {} as DataTableResolvedLabels;
  for (const [key, messageKey] of Object.entries(LABEL_MESSAGE_KEYS) as [keyof DataTableLabels, VueCoreMessageKey][]) {
    resolved[key] = resolveLibraryText(messageKey, props.labels?.[key] ?? appOptions.dataTable?.labels?.[key]);
  }
  return resolved;
});

const limit = computed((): number => {
  return Math.min(props.limit, settings.value.maxLimit);
});

const controlProps = computed(() => {
  return {
    showTotal: settings.value.showTotal,
    showLimit: settings.value.showLimit,
    showPageSelect: settings.value.showPageSelect,
    showDownloadPage: settings.value.showDownloadPage,
    showDownloadAll: settings.value.showDownloadAll,
    current: props.current,
    limit: limit.value,
    maxLimit: settings.value.maxLimit,
    maxPagination: settings.value.maxPagination,
    totalCount: props.totalCount ?? props.dataList.length,
    formatTotalCount: settings.value.formatTotalCount,
    labels: labels.value
  };
});

/** 選択している行。行のオブジェクトが差し替わっても内容が同じなら選択を保てるよう、行そのものを持つ */
const selectedRow = shallowRef<T | undefined>(undefined);

/** 表示する行。ページ内ソート中は dataList を並べ替えたコピー、それ以外は dataList そのもの */
const rows = computed((): T[] => {
  const header = canSort.value && settings.value.sortMode === 'page' ? headers.value.find(header => header.id === sortKey.value) : undefined;
  if (!header) {
    return props.dataList;
  }
  const compare = header.compare ?? ((a: T, b: T): number => {
    const key = header.sortKey ?? header.id;
    return compareValues(getValueByPath(a, key), getValueByPath(b, key), header.type ?? 'string');
  });
  return [...props.dataList].sort((a, b) => descending.value ? compare(b, a) : compare(a, b));
});

/** 選択している行の、表示順でのインデックス。同じ参照が無ければ内容で探す */
const selectedIndex = computed((): number => {
  const selected = selectedRow.value;
  if (selected == null) {
    return -1;
  }
  const index = rows.value.indexOf(selected);
  if (index !== -1) {
    return index;
  }
  const json = stringifyValue(selected);
  if (json === '') {
    return -1;
  }
  return rows.value.findIndex(row => stringifyValue(row) === json);
});

/** データが無い行の colspan。colspan を持つヘッダはその数で数える。ヘッダが無いときは指定しない */
const totalColSize = computed((): number | undefined => {
  return headers.value.reduce((acc, cur) => acc + (cur.colspan == null ? 1 : Number(cur.colspan)), 0) || undefined;
});

const toCssSize = (size: string | number | undefined): string | undefined => {
  if (size == null) {
    return undefined;
  }
  return typeof size === 'number' ? `${size}px` : size;
};

/**
 * 列の幅を px の数値にする。幅の指定が無い列は 0、px 以外の単位は undefined を返す
 */
const toPixels = (size: string | number | undefined): number | undefined => {
  if (size == null || size === '') {
    return 0;
  }
  if (typeof size === 'number') {
    return size;
  }
  return /^\d+(\.\d+)?px$/.test(size) ? parseFloat(size) : undefined;
};

/**
 * tableLayout が fixed のときの、table の最小幅(px)。
 * 列幅の合計を最小幅にして、合計が表示領域より大きいときに幅の指定が無い列が潰れないようにする。
 * px 以外の単位で指定した列があるときは合計を出せないため、undefined を返す
 */
const layoutMinWidth = computed((): number | undefined => {
  if (settings.value.tableLayout !== 'fixed') {
    return undefined;
  }
  let total = 0;
  for (const header of innerHeaders.value) {
    const pixels = toPixels(header.width ?? header.minWidth);
    if (pixels == null) {
      return undefined;
    }
    total += pixels;
  }
  return total;
});

/** 外枠の高さの指定があるか */
const hasOuterHeight = computed((): boolean => {
  return settings.value.outerHeight != null || settings.value.outerMinHeight != null || settings.value.outerMaxHeight != null;
});

/** 外枠の幅の指定が無く、外枠の幅をテーブルの幅に合わせるか */
const followsTableWidth = computed((): boolean => settings.value.outerWidth == null && settings.value.tableWidth != null);

/**
 * 外枠に付ける style。
 * 外枠の幅をテーブルの幅に合わせるときも、置かれた場所の幅は超えない
 */
const outerStyle = computed((): StyleValue => {
  const { outerWidth, outerMinWidth, outerMaxWidth, outerHeight, outerMinHeight, outerMaxHeight, tableWidth, tableMaxWidth } = settings.value;
  let maxWidth = toCssSize(outerMaxWidth);
  if (maxWidth == null && outerWidth == null) {
    maxWidth = tableWidth == null ? toCssSize(tableMaxWidth) : '100%';
  }
  return {
    width: toCssSize(outerWidth ?? tableWidth),
    minWidth: toCssSize(outerMinWidth),
    maxWidth,
    height: toCssSize(outerHeight),
    minHeight: toCssSize(outerMinHeight),
    maxHeight: toCssSize(outerMaxHeight)
  };
});

/** テーブルを表示する領域に付ける style */
const contentStyle = computed((): StyleValue => {
  if (hasOuterHeight.value) {
    return undefined;
  }
  return {
    height: toCssSize(settings.value.tableHeight),
    minHeight: toCssSize(settings.value.tableMinHeight),
    maxHeight: toCssSize(settings.value.tableMaxHeight)
  };
});

/**
 * table に付ける、幅の style。
 * 外枠の幅をテーブルの幅に合わせるときは、table を外枠いっぱいに広げたまま、テーブルの幅を最小幅にする
 */
const tableSizeStyle = computed((): StyleValue => {
  const { tableWidth, tableMinWidth, tableMaxWidth } = settings.value;
  let minWidth = toCssSize(tableMinWidth);
  if (minWidth == null) {
    const layoutMin = layoutMinWidth.value;
    if (followsTableWidth.value) {
      const pixels = toPixels(tableWidth);
      minWidth = layoutMin != null && pixels != null && pixels < layoutMin ? `${layoutMin}px` : toCssSize(tableWidth);
    } else if (layoutMin != null) {
      minWidth = `${layoutMin}px`;
    }
  }
  return {
    width: followsTableWidth.value ? undefined : toCssSize(tableWidth),
    minWidth,
    maxWidth: toCssSize(tableMaxWidth)
  };
});

const wrapsHeader = (header: DataTableHeader<T>): boolean => {
  return header.nowrap == null ? settings.value.tableLayout === 'fixed' : !header.nowrap;
};

const headerStyle = (header: DataTableHeader<T>): StyleValue => {
  return {
    width: toCssSize(header.width),
    minWidth: toCssSize(header.minWidth),
    maxWidth: toCssSize(header.maxWidth)
  };
};

const ariaSort = (id: string): 'ascending' | 'descending' | undefined => {
  if (!canSort.value || sortKey.value !== id) {
    return undefined;
  }
  return descending.value ? 'descending' : 'ascending';
};

const caretDirection = (id: string): 'up' | 'down' | undefined => {
  if (!canSort.value || sortKey.value !== id) {
    return undefined;
  }
  return descending.value ? 'down' : 'up';
};

const rowNumber = (index: number): number => {
  return (props.current - 1) * limit.value + index + 1;
};

/** スロットが描画した行の要素。データが無い行と読み込み中の行は含めない */
const rowElements = (): HTMLTableRowElement[] => {
  return Array.from(refTbody.value?.children ?? [])
    .filter((el): el is HTMLTableRowElement => el.tagName === 'TR' && !el.classList.contains('dwui-data-table-no-data') && !el.classList.contains('dwui-data-table-loading'));
};

const cellsOf = (tr: HTMLTableRowElement): HTMLTableCellElement[] => {
  return Array.from(tr.children).filter((el): el is HTMLTableCellElement => el.tagName === 'TD' || el.tagName === 'TH');
};

const emitHeaders = (): void => {
  emit('emit:updateHeader', innerHeaders.value.map(header => ({ ...header })));
};

/**
 * 行に選択状態と並べ替えの状態を反映する。
 * 行はスロットで描画されるため、描画後の DOM に対してここで反映する
 */
const syncRows = (): void => {
  const trs = rowElements();
  // 差し込む位置の線は、その位置の行の上に出す。末尾に差し込むときだけ、最後の行の下に出す
  const position = dropPosition.value;
  for (const [index, tr] of trs.entries()) {
    tr.classList.toggle('dwui-selected', index === selectedIndex.value);
    tr.draggable = settings.value.reorderable;
    tr.classList.toggle('dwui-dragging', index === dragFrom.value);
    tr.classList.toggle('dwui-drop-before', index === position);
    tr.classList.toggle('dwui-drop-after', position === trs.length && index === trs.length - 1);
  }
};

/**
 * 選択している行がスクロール領域に収まるようにスクロールする。sticky なヘッダの下に隠れないようにする
 */
const scrollToSelectedRow = (): void => {
  const pane = refContent.value;
  const tr = rowElements()[selectedIndex.value];
  if (!pane || !tr) {
    return;
  }
  const headerHeight = refThead.value?.offsetHeight ?? 0;
  const top = tr.offsetTop;
  const bottom = top + tr.offsetHeight;
  if (top < pane.scrollTop + headerHeight) {
    pane.scrollTop = top - headerHeight;
  } else if (pane.scrollTop + pane.clientHeight < bottom) {
    pane.scrollTop = bottom - pane.clientHeight;
  }
};

/**
 * 選択を変えて通知する。解除は row に undefined、index に -1 を渡す
 */
const select = (row: T | undefined, index: number): void => {
  selectedRow.value = row;
  emit('emit:selectRow', row, index);
};

/**
 * 行を選択する。選択している行なら選択を解除する
 */
const clickRow = (row: T, index: number): void => {
  if (!settings.value.selectable) {
    return;
  }
  if (index === selectedIndex.value) {
    select(undefined, -1);
  } else {
    select(row, index);
    // カーソルキーでの移動は、この領域にフォーカスがある間だけ受け付ける
    refContent.value?.focus({ preventScroll: true });
  }
};

const dblclickRow = (row: T, index: number): void => {
  if (index !== selectedIndex.value) {
    clickRow(row, index);
  }
  emit('emit:dblclickRow', row, index);
};

/**
 * 行を選択している間、カーソルキー(↑↓)で選択を移動する。
 * 行内の入力欄などにフォーカスがあるときは、その要素のキー操作を妨げないよう何もしない
 */
const onKeyDown = (event: KeyboardEvent): void => {
  if (event.target !== event.currentTarget || selectedIndex.value < 0) {
    return;
  }
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') {
    return;
  }
  const index = selectedIndex.value + (event.key === 'ArrowUp' ? -1 : 1);
  if (index < 0 || rows.value.length <= index) {
    return;
  }
  event.preventDefault();
  select(rows.value[index], index);
};

const onClickSort = (header: DataTableHeader<T>): void => {
  if (!canSort.value || props.dataList.length === 0) {
    return;
  }
  descending.value = sortKey.value === header.id ? !descending.value : false;
  sortKey.value = header.id;
  emit('emit:changeSort', {
    sortKey: sortKey.value,
    descending: descending.value
  });
};

/**
 * 行のドラッグを始める。
 * 行内の入力欄などにフォーカスがあるときは、文字の選択などの操作を妨げないようドラッグを始めない
 */
const onDragStart = (event: DragEvent): void => {
  const trs = rowElements();
  const index = trs.indexOf(event.target as HTMLTableRowElement);
  if (!settings.value.reorderable || index === -1) {
    return;
  }
  const active = document.activeElement;
  if (active && trs[index].contains(active) && active.matches('input, textarea, select, button, [contenteditable]')) {
    event.preventDefault();
    return;
  }
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    // Firefox はデータが無いとドラッグを始めない
    event.dataTransfer.setData('text/plain', '');
  }
  // ドラッグ中の class は、ブラウザがドラッグ中の表示を作った後の dragover で付ける
  dragFrom.value = index;
};

/**
 * ポインタが行の上半分にあればその行の前、下半分にあれば後ろを、差し込む位置にする。
 * 行が動かない位置(ドラッグしている行の前後)には差し込まない
 */
const onDragOver = (event: DragEvent): void => {
  if (dragFrom.value < 0) {
    return;
  }
  const trs = rowElements();
  const tr = (event.target as Element).closest('tr');
  const index = tr ? trs.indexOf(tr) : -1;
  let position = -1;
  if (tr && index !== -1) {
    const rect = tr.getBoundingClientRect();
    position = event.clientY < rect.top + rect.height / 2 ? index : index + 1;
    if (position === dragFrom.value || position === dragFrom.value + 1) {
      position = -1;
    }
  }
  if (position !== -1) {
    // ドロップを受け付ける
    event.preventDefault();
  }
  if (position !== dropPosition.value || !trs[dragFrom.value]?.classList.contains('dwui-dragging')) {
    dropPosition.value = position;
    syncRows();
  }
};

const onDragLeave = (event: DragEvent): void => {
  // 行から行への移動では何もせず、一覧の外に出たときだけ差し込む位置を消す
  if (0 <= dropPosition.value && !refTbody.value?.contains(event.relatedTarget as Node | null)) {
    dropPosition.value = -1;
    syncRows();
  }
};

const onDrop = (event: DragEvent): void => {
  if (dragFrom.value < 0 || dropPosition.value < 0) {
    return;
  }
  event.preventDefault();
  const from = dragFrom.value;
  // 差し込む位置は移動前の並びで数えているため、後ろへ動かすときは自分の分を引く
  const to = from < dropPosition.value ? dropPosition.value - 1 : dropPosition.value;
  onDragEnd();
  emit('emit:reorder', from, to);
};

const onDragEnd = (): void => {
  if (0 <= dragFrom.value) {
    dragFrom.value = -1;
    dropPosition.value = -1;
    syncRows();
  }
};

/**
 * ヘッダが無いときは、ヘッダを必要とする機能が使えないことを警告のダイアログで知らせる
 *
 * @returns {boolean} ヘッダがあるか
 */
const requireHeaders = (): boolean => {
  if (headers.value.length) {
    return true;
  }
  void showWarningDialog(() => resolveLibraryText('dwui.data-table.headers-required'));
  return false;
};

const onDownloadPage = (): void => {
  if (requireHeaders()) {
    emit('emit:downloadPage');
  }
};

const onDownloadAll = (): void => {
  if (requireHeaders()) {
    emit('emit:downloadAll');
  }
};

/**
 * 列幅の変更を始める。すべての列の幅を今の表示幅で固定してから変更する
 */
const onResizeStart = (event: PointerEvent, index: number): void => {
  if (!settings.value.resizable) {
    return;
  }
  event.preventDefault();
  const headerRow = refThead.value?.firstElementChild as HTMLTableRowElement | null;
  const cells = headerRow ? cellsOf(headerRow) : [];
  for (const [i, cell] of cells.entries()) {
    widths.value[headers.value[i].id] = cell.getBoundingClientRect().width;
  }
  resizing.value = { index, x: event.clientX };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  emitHeaders();
};

/**
 * 対象の列の幅をポインタの移動量だけ変え、右側の列に均等に打ち消す
 */
const onResizing = (event: PointerEvent): void => {
  if (!resizing.value) {
    return;
  }
  const moved = event.clientX - resizing.value.x;
  if (moved === 0) {
    return;
  }
  resizing.value.x = event.clientX;
  const index = resizing.value.index;
  const ids = headers.value.map(header => header.id);
  widths.value[ids[index]] += moved;
  const share = moved / (ids.length - index - 1);
  for (const id of ids.slice(index + 1)) {
    widths.value[id] -= share;
  }
};

const onResizeEnd = (): void => {
  if (resizing.value) {
    resizing.value = undefined;
    emitHeaders();
  }
};

onMounted(() => {
  // 行の描画は利用側のタイミングで行われるため、tbody の行の増減を監視して反映する
  rowObserver = new MutationObserver(syncRows);
  if (refTbody.value) {
    rowObserver.observe(refTbody.value, { childList: true });
  }
  syncRows();
});

onBeforeUnmount(() => {
  rowObserver?.disconnect();
});

watch(headers, (newValue, oldValue) => {
  // 列の構成が変わったときは、変更した列幅を引き継がない
  const newIds = newValue.map(header => header.id);
  const oldIds = oldValue.map(header => header.id);
  if (newIds.length !== oldIds.length || newIds.some(id => !oldIds.includes(id))) {
    widths.value = {};
  }
});

watch(() => props.loading, (newValue, oldValue) => {
  // 読み込みが終わったら、前のデータに対する選択は引き継がない。
  // ページ内ソートも同様だが、remote のソート条件は再取得後も有効なので保つ
  if (oldValue && !newValue) {
    if (settings.value.sortMode === 'page') {
      sortKey.value = '';
      descending.value = false;
    }
    if (selectedRow.value != null) {
      select(undefined, -1);
    }
  }
});

watch(selectedIndex, (newValue) => {
  if (0 <= newValue) {
    scrollToSelectedRow();
  }
}, { flush: 'post' });

watch(selectedIndex, syncRows, { flush: 'post' });

watch(() => settings.value.reorderable, syncRows, { flush: 'post' });

defineExpose({
  /** ソートの状態を返す */
  getSortContext: (): DataTableSortContext => {
    return {
      sortKey: sortKey.value,
      descending: descending.value
    };
  }
});
</script>

<style>
:where(.dwui-data-table-content) {
  /* 行のスクロール位置の基準にする */
  position: relative;
  overflow: auto;
}

:where(.dwui-data-table.dwui-outer-height) {
  display: flex;
  flex-direction: column;
}

:where(.dwui-data-table.dwui-outer-height > .dwui-data-table-controls) {
  flex: none;
}

:where(.dwui-data-table.dwui-outer-height > .dwui-data-table-content) {
  flex: 1 1 auto;
  min-height: 0;
}

:where(.dwui-data-table-content:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: calc(var(--dwui-outline-width-focus-ring, 2px) * -1);
}

:where(.dwui-data-table table) {
  /* collapse にするとスクロール時に sticky なヘッダの境界線が動いて行が透けるため separate にする */
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
}

:where(.dwui-data-table.dwui-table-layout-fixed table) {
  table-layout: fixed;
}

:where(.dwui-data-table th) {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 0.33em 0;
  border: 1px solid var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  border-right: none;
  background: var(--dwui-background-data-table-header, light-dark(#e8e8e8, #3a3a3a));
  color: var(--dwui-color-text-data-table-header, inherit);
  text-align: center;
  white-space: nowrap;
}

:where(.dwui-data-table th.dwui-wrap) {
  white-space: normal;
  word-break: var(--dwui-word-break-data-table, break-all);
  overflow-wrap: anywhere;
}

:where(.dwui-data-table.dwui-table-layout-fixed th) {
  overflow: hidden;
}

:where(.dwui-data-table th:last-child) {
  border-right: 1px solid var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
}

:where(.dwui-data-table-sort) {
  display: inline-flex;
  align-items: center;
  gap: 0.17em;
}

:where(.dwui-data-table-sort[role='button']) {
  cursor: pointer;
}

/* 折り返さないヘッダの文字が列の幅に収まらないときに省略して表示する */
:where(.dwui-data-table.dwui-table-layout-fixed .dwui-data-table-sort) {
  max-width: 100%;
}

:where(.dwui-data-table.dwui-table-layout-fixed .dwui-data-table-label) {
  overflow: hidden;
  min-width: 0;
  text-overflow: ellipsis;
}

:where(.dwui-data-table-sort:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-data-table-resizer) {
  position: absolute;
  top: 0;
  right: 0;
  width: 10px;
  height: 100%;
  cursor: col-resize;
  touch-action: none;
}

:where(.dwui-data-table td) {
  padding: 0.25em;
  border-top: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  border-left: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  line-height: 1.2em;
  word-break: var(--dwui-word-break-data-table, break-all);
  overflow-wrap: anywhere;
}

/* 折り返さない指定をしたセルの内容が隣の列にはみ出さないようにする */
:where(.dwui-data-table.dwui-table-layout-fixed td) {
  overflow: hidden;
  text-overflow: ellipsis;
}

:where(.dwui-data-table tbody tr:first-child td) {
  border-top: none;
}

:where(.dwui-data-table tbody tr:last-child td) {
  border-bottom: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
}

:where(.dwui-data-table td:last-child) {
  border-right: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
}

:where(.dwui-data-table tbody tr:nth-child(odd)) {
  background: var(--dwui-background-data-table-row-odd, light-dark(#ffffff, #1e1e1e));
  transition: background-color 1s ease;
}

:where(.dwui-data-table tbody tr:nth-child(even)) {
  background: var(--dwui-background-data-table-row-even, light-dark(#f4f4f4, #262626));
  transition: background-color 1s ease;
}

:where(.dwui-data-table tbody tr:not(.dwui-selected, .dwui-data-table-no-data, .dwui-data-table-loading):hover) {
  background: var(--dwui-background-data-table-row-hover, light-dark(#e0f7fa, #2f4f4f));
}

:where(.dwui-data-table tbody tr.dwui-selected) {
  background: var(--dwui-background-data-table-row-selected, light-dark(#fff3b0, #5a4a00));
}

:where(.dwui-data-table.dwui-reorderable tbody tr[draggable='true']) {
  cursor: grab;
}

:where(.dwui-data-table tbody tr.dwui-dragging) {
  opacity: var(--dwui-opacity-data-table-row-dragging, 0.4);
}

/* 差し込む位置の線。行の高さを変えないよう、セルの内側の影で描く */
:where(.dwui-data-table tbody tr.dwui-drop-before td) {
  box-shadow: inset 0 var(--dwui-border-width-data-table-drop-indicator, 2px) 0 0 var(--dwui-border-color-data-table-drop-indicator, light-dark(#1976d2, #64b5f6));
}

:where(.dwui-data-table tbody tr.dwui-drop-after td) {
  box-shadow: inset 0 calc(var(--dwui-border-width-data-table-drop-indicator, 2px) * -1) 0 0 var(--dwui-border-color-data-table-drop-indicator, light-dark(#1976d2, #64b5f6));
}

:where(.dwui-data-table-no-data td) {
  padding: 0.83em 0;
  color: var(--dwui-color-text-data-table-no-data, light-dark(#808080, #a0a0a0));
  text-align: center;
}

:where(.dwui-data-table tbody tr.dwui-data-table-loading) {
  background: var(--dwui-overlay-color-data-table-loading, transparent);
}

:where(.dwui-data-table-loading td) {
  height: var(--dwui-height-data-table-loading, 120px);
  padding: 0;
  border: none;
}

/* 表が横にスクロールしていても、表示している領域の中央に置く */
:where(.dwui-data-table-loading-content) {
  position: sticky;
  left: 50%;
  display: flex;
  width: fit-content;
  transform: translateX(-50%);
}

:where(.dwui-data-table-loading-spinner) {
  width: var(--dwui-size-data-table-loading-spinner, 40px);
  height: var(--dwui-size-data-table-loading-spinner, 40px);
  border: var(--dwui-border-width-data-table-loading-spinner, 4px) solid var(--dwui-border-color-data-table-loading-spinner, light-dark(rgba(0, 0, 0, 0.15), rgba(255, 255, 255, 0.2)));
  border-top-color: var(--dwui-border-color-data-table-loading-spinner-accent, light-dark(rgba(47, 90, 74, 0.8), rgba(140, 200, 170, 0.8)));
  border-radius: 50%;
  animation: dwui-data-table-loading-spin 0.8s linear infinite;
}

@keyframes dwui-data-table-loading-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
