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
・ヘッダドラッグによる列入れ替え(制限事項あり)
・ヘッダ列幅変更

一覧のデータ部(tbody内のコンテンツ)は利用者が定義する
-->
<template>
  <section
    class="dwui-data-table"
    :class="{ 'dwui-selectable': props.selectable }"
  >
    <DataTableControls
      v-if="props.controls === 'both' || props.controls === 'top'"
      v-bind="controlProps"
      :pagination="props.pagination === 'both' || props.pagination === 'top'"
      @emit:change-page="emit('emit:changePage', $event)"
      @emit:change-limit="emit('emit:changeLimit', $event)"
      @emit:download-page="emit('emit:downloadPage')"
      @emit:download-all="emit('emit:downloadAll')"
    />
    <div
      ref="refContent"
      class="dwui-data-table-content"
      :class="[{ 'dwui-loading': props.loading }, props.contentClass]"
      :style="props.contentStyle"
      tabindex="-1"
      @keydown="onKeyDown"
    >
      <table
        :class="props.tableClass"
        :style="props.tableStyle"
      >
        <thead ref="refThead">
          <tr>
            <th
              v-for="(header, index) in innerHeaders"
              :key="header.id"
              :rowspan="header.rowspan"
              :colspan="header.colspan"
              :title="header.title"
              :style="headerStyle(header)"
              :aria-sort="ariaSort(header.id)"
              scope="col"
              @dragover.prevent
              @drop="onDrop($event, index)"
            >
              <div
                class="dwui-data-table-header"
                :draggable="props.reorderable"
                @dragstart="onDragStart($event, index)"
                @dragend="onDragEnd"
              >
                <span
                  class="dwui-data-table-sort"
                  :role="props.sortable ? 'button' : undefined"
                  :tabindex="props.sortable ? 0 : undefined"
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
                    v-html="resolveLabel(header.label)"
                  />
                  <span v-else>{{ resolveLabel(header.label) }}</span>
                </span>
              </div>
              <div
                v-if="props.resizable && index < innerHeaders.length - 1"
                class="dwui-data-table-resizer"
                @pointerdown="onResizeStart($event, index)"
                @pointermove="onResizing"
                @pointerup="onResizeEnd"
                @pointercancel="onResizeEnd"
              />
            </th>
          </tr>
        </thead>
        <tbody ref="refTbody">
          <template v-if="!props.loading">
            <slot
              :click-row="clickRow"
              :dblclick-row="dblclickRow"
              :row-number="rowNumber"
              :selected-index="selectedIndex"
            />
            <tr
              v-if="props.dataList.length === 0 && props.showNoData"
              class="dwui-data-table-no-data"
            >
              <td :colspan="totalColSize">
                {{ labels.noData }}
              </td>
            </tr>
          </template>
        </tbody>
      </table>
      <div
        v-if="props.loading"
        class="dwui-data-table-loading"
      >
        <slot name="loading">
          <div class="dwui-data-table-loading-spinner" />
        </slot>
      </div>
    </div>
    <DataTableControls
      v-if="props.controls === 'both' || props.controls === 'bottom'"
      v-bind="controlProps"
      :pagination="props.pagination === 'both' || props.pagination === 'bottom'"
      @emit:change-page="emit('emit:changePage', $event)"
      @emit:change-limit="emit('emit:changeLimit', $event)"
      @emit:download-page="emit('emit:downloadPage')"
      @emit:download-all="emit('emit:downloadAll')"
    />
  </section>
</template>

<script setup lang="ts" generic="T">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { StyleValue } from 'vue';
import { SvgPointingTriangle } from '@digitalwalletcorp/vue-svg-icons';
import DataTableControls from '@/internal/data-table-controls.vue';
import { compareValues, getValueByPath, resolveLabel, stringifyValue } from '@/internal/data-table-value';
import type { DataTableEmits, DataTableHeader, DataTableLabels, DataTableProps, DataTableResolvedLabels, DataTableSlots, DataTableSortContext } from '@/types/data-table';

const props = withDefaults(defineProps<DataTableProps<T>>(), {
  loading: false,
  totalCount: undefined,
  current: 1,
  limit: 100,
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
  reorderable: true,
  resizable: true,
  sortable: true,
  formatTotalCount: undefined,
  contentClass: undefined,
  contentStyle: undefined,
  tableClass: undefined,
  tableStyle: undefined,
  labels: undefined
});

const emit = defineEmits<DataTableEmits<T>>();

defineSlots<DataTableSlots<T>>();

/** 列の入れ替えで td に付ける、テンプレートでの元の位置 */
const COLUMN_ATTRIBUTE = 'data-dwui-column';

const refContent = ref<HTMLDivElement>();
const refThead = ref<HTMLTableSectionElement>();
const refTbody = ref<HTMLTableSectionElement>();

/** headers の id の並び。スロットの td はこの順に並んでいる前提 */
const originalIds = ref<string[]>(props.headers.map(header => header.id));
/** 表示している列の id の並び */
const displayIds = ref<string[]>([...originalIds.value]);
/** 列幅の変更で決めた幅(px)。id をキーにする */
const widths = ref<Record<string, number>>({});
/** ソートしているヘッダの id */
const sortKey = ref('');
/** 降順でソートしているか */
const descending = ref(false);
/** ドラッグ中のヘッダの表示位置 */
const dragIndex = ref<number>();
/** 列幅の変更中の、対象の表示位置とポインタの X 座標 */
const resizing = ref<{ index: number; x: number }>();

let rowObserver: MutationObserver | undefined;

const headerById = computed((): Map<string, DataTableHeader<T>> => {
  return new Map(props.headers.map(header => [header.id, header]));
});

/** 表示順に並べ、列幅の変更を反映したヘッダ */
const innerHeaders = computed((): DataTableHeader<T>[] => {
  const headers: DataTableHeader<T>[] = [];
  for (const id of displayIds.value) {
    const header = headerById.value.get(id);
    if (header) {
      headers.push(widths.value[id] == null ? header : { ...header, width: widths.value[id] });
    }
  }
  return headers;
});

/** 表示位置ごとの、テンプレートでの元の列の位置 */
const columnOrder = computed((): number[] => {
  return displayIds.value.map(id => originalIds.value.indexOf(id));
});

const labels = computed((): DataTableResolvedLabels => {
  const merged: Required<DataTableLabels> = {
    totalCount: 'Total',
    totalUnit: '',
    limit: 'Rows per page',
    noData: 'No data found',
    pageNumber: 'Page',
    downloadPage: 'Download this page',
    downloadAll: 'Download all',
    firstPage: 'First page',
    previousPage: 'Previous page',
    previousPages: 'Previous pages',
    nextPages: 'Next pages',
    nextPage: 'Next page',
    lastPage: 'Last page',
    ...props.labels
  };
  const resolved = {} as DataTableResolvedLabels;
  for (const key of Object.keys(merged) as (keyof DataTableLabels)[]) {
    const label = merged[key];
    resolved[key] = typeof label === 'function' ? label() : label;
  }
  return resolved;
});

const limit = computed((): number => {
  return Math.min(props.limit, props.maxLimit);
});

const controlProps = computed(() => {
  return {
    showTotal: props.showTotal,
    showLimit: props.showLimit,
    showPageSelect: props.showPageSelect,
    showDownloadPage: props.showDownloadPage,
    showDownloadAll: props.showDownloadAll,
    current: props.current,
    limit: limit.value,
    maxLimit: props.maxLimit,
    maxPagination: props.maxPagination,
    totalCount: props.totalCount ?? props.dataList.length,
    formatTotalCount: props.formatTotalCount,
    labels: labels.value
  };
});

/** 選択している行。行のオブジェクトが差し替わっても内容が同じなら選択を保てるよう、行そのものを持つ */
const selectedRow = shallowRef<T | undefined>(undefined);

/** 選択している行のインデックス。同じ参照が無ければ内容で探す */
const selectedIndex = computed((): number => {
  const selected = selectedRow.value;
  if (selected == null) {
    return -1;
  }
  const index = props.dataList.indexOf(selected);
  if (index !== -1) {
    return index;
  }
  const json = stringifyValue(selected);
  if (json === '') {
    return -1;
  }
  return props.dataList.findIndex(row => stringifyValue(row) === json);
});

/** データが無い行の colspan。colspan を持つヘッダはその数で数える */
const totalColSize = computed((): number => {
  return props.headers.reduce((acc, cur) => acc + (cur.colspan == null ? 1 : Number(cur.colspan)), 0);
});

const toCssSize = (size: string | number | undefined): string | undefined => {
  if (size == null) {
    return undefined;
  }
  return typeof size === 'number' ? `${size}px` : size;
};

const headerStyle = (header: DataTableHeader<T>): StyleValue => {
  return {
    width: toCssSize(header.width),
    minWidth: toCssSize(header.minWidth),
    maxWidth: toCssSize(header.maxWidth)
  };
};

const ariaSort = (id: string): 'ascending' | 'descending' | undefined => {
  if (sortKey.value !== id) {
    return undefined;
  }
  return descending.value ? 'descending' : 'ascending';
};

const caretDirection = (id: string): 'up' | 'down' | undefined => {
  if (!props.sortable || sortKey.value !== id) {
    return undefined;
  }
  return descending.value ? 'down' : 'up';
};

const rowNumber = (index: number): number => {
  return (props.current - 1) * limit.value + index + 1;
};

/** スロットが描画した行。データが無い行は含めない */
const rows = (): HTMLTableRowElement[] => {
  return Array.from(refTbody.value?.children ?? [])
    .filter((el): el is HTMLTableRowElement => el.tagName === 'TR' && !el.classList.contains('dwui-data-table-no-data'));
};

const cellsOf = (tr: HTMLTableRowElement): HTMLTableCellElement[] => {
  return Array.from(tr.children).filter((el): el is HTMLTableCellElement => el.tagName === 'TD' || el.tagName === 'TH');
};

const emitHeaders = (): void => {
  emit('emit:updateHeader', innerHeaders.value.map(header => ({ ...header })));
};

/**
 * 行に選択状態の class を付け、td を表示順に並べ替える。
 * 行はスロットで描画されるため、描画後の DOM に対してここで反映する
 */
const syncRow = (tr: HTMLTableRowElement, index: number): void => {
  tr.classList.toggle('dwui-selected', index === selectedIndex.value);
  const cells = cellsOf(tr);
  // ヘッダと td が 1対1 の行だけ並べ替える
  if (cells.length !== originalIds.value.length) {
    return;
  }
  const tagged = cells[0].hasAttribute(COLUMN_ATTRIBUTE);
  const reordered = columnOrder.value.some((original, index) => original !== index);
  if (!tagged && !reordered) {
    return;
  }
  if (!tagged) {
    // 初めて見る行の td はテンプレートの順に並んでいるので、その位置を元の列の位置として覚える
    cells.forEach((cell, i) => cell.setAttribute(COLUMN_ATTRIBUTE, String(i)));
  }
  const byColumn = new Map(cells.map(cell => [Number(cell.getAttribute(COLUMN_ATTRIBUTE)), cell]));
  for (const original of columnOrder.value) {
    const cell = byColumn.get(original);
    if (cell) {
      tr.appendChild(cell);
    }
  }
  if (!reordered) {
    cells.forEach(cell => cell.removeAttribute(COLUMN_ATTRIBUTE));
  }
};

const syncRows = (): void => {
  rows().forEach((tr, index) => syncRow(tr, index));
};

/**
 * 選択している行がスクロール領域に収まるようにスクロールする。sticky なヘッダの下に隠れないようにする
 */
const scrollToSelectedRow = (): void => {
  const pane = refContent.value;
  const tr = rows()[selectedIndex.value];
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
  if (!props.selectable) {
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
  if (index < 0 || props.dataList.length <= index) {
    return;
  }
  event.preventDefault();
  select(props.dataList[index], index);
};

const onClickSort = (header: DataTableHeader<T>): void => {
  if (!props.sortable || props.dataList.length === 0) {
    return;
  }
  descending.value = sortKey.value === header.id ? !descending.value : false;
  sortKey.value = header.id;
  const compare = header.compare ?? ((a: T, b: T): number => {
    const key = header.sortKey ?? header.id;
    return compareValues(getValueByPath(a, key), getValueByPath(b, key), header.type ?? 'string');
  });
  const sorted = [...props.dataList].sort((a, b) => descending.value ? compare(b, a) : compare(a, b));
  emit('emit:sortData', sorted);
};

const onDragStart = (event: DragEvent, index: number): void => {
  if (!props.reorderable) {
    event.preventDefault();
    return;
  }
  // Firefox はデータを設定しないとドラッグが始まらない
  event.dataTransfer?.setData('text/plain', String(index));
  dragIndex.value = index;
};

const onDragEnd = (): void => {
  dragIndex.value = undefined;
};

/**
 * ドロップした th の左半分なら th の前、右半分なら th の後ろにドラッグ中の列を移す
 */
const onDrop = (event: DragEvent, index: number): void => {
  const source = dragIndex.value;
  dragIndex.value = undefined;
  if (!props.reorderable || source == null) {
    return;
  }
  event.preventDefault();
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const target = event.clientX < rect.left + rect.width / 2 ? index : index + 1;
  const ids = [...displayIds.value];
  const [id] = ids.splice(source, 1);
  ids.splice(source < target ? target - 1 : target, 0, id);
  if (ids.some((value, i) => value !== displayIds.value[i])) {
    displayIds.value = ids;
    emitHeaders();
  }
};

/**
 * 列幅の変更を始める。すべての列の幅を今の表示幅で固定してから変更する
 */
const onResizeStart = (event: PointerEvent, index: number): void => {
  if (!props.resizable) {
    return;
  }
  event.preventDefault();
  const headerRow = refThead.value?.firstElementChild as HTMLTableRowElement | null;
  const cells = headerRow ? cellsOf(headerRow) : [];
  for (const [i, cell] of cells.entries()) {
    widths.value[displayIds.value[i]] = cell.getBoundingClientRect().width;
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
  const ids = displayIds.value;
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

watch(() => props.headers, (newValue, oldValue) => {
  const newIds = newValue.map(header => header.id);
  const oldIds = oldValue.map(header => header.id);
  if (newIds.length === oldIds.length && newIds.every(id => oldIds.includes(id))) {
    // 同じ列の並び替えは、利用側が emit:updateHeader の結果を書き戻したか、並びを指定し直したものとして表示順に採る
    displayIds.value = newIds;
  } else {
    originalIds.value = newIds;
    displayIds.value = [...newIds];
    widths.value = {};
  }
});

watch(() => props.loading, (newValue, oldValue) => {
  // 読み込みが終わったら、前のデータに対するソートと選択は引き継がない
  if (oldValue && !newValue) {
    sortKey.value = '';
    descending.value = false;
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

watch([selectedIndex, columnOrder], syncRows, { flush: 'post' });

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
  /* 読み込み中の表示と行のスクロール位置の基準にする */
  position: relative;
  overflow: auto;
}

:where(.dwui-data-table-content:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: calc(var(--dwui-outline-width-focus-ring, 2px) * -1);
}

:where(.dwui-data-table-content.dwui-loading) {
  min-height: var(--dwui-height-data-table-loading, 120px);
}

:where(.dwui-data-table table) {
  /* collapse にするとスクロール時に sticky なヘッダの境界線が動いて行が透けるため separate にする */
  border-collapse: separate;
  border-spacing: 0;
  width: 100%;
}

:where(.dwui-data-table th) {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 4px 0;
  border: 1px solid var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  border-right: none;
  background: var(--dwui-background-data-table-header, light-dark(#e8e8e8, #3a3a3a));
  color: var(--dwui-color-text-data-table-header, inherit);
  text-align: center;
  white-space: nowrap;
}

:where(.dwui-data-table th:last-child) {
  border-right: 1px solid var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
}

:where(.dwui-data-table-header[draggable='true']) {
  cursor: move;
}

:where(.dwui-data-table-sort) {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

:where(.dwui-data-table-sort[role='button']) {
  cursor: pointer;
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
  padding: 3px;
  border-top: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  border-left: 1px dotted var(--dwui-border-color-data-table, light-dark(#818181, #5a5a5a));
  line-height: 1.2em;
  word-break: break-all;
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

:where(.dwui-data-table.dwui-selectable tbody tr) {
  cursor: pointer;
}

:where(.dwui-data-table tbody tr:not(.dwui-selected, .dwui-data-table-no-data):hover) {
  background: var(--dwui-background-data-table-row-hover, light-dark(#e0f7fa, #2f4f4f));
}

:where(.dwui-data-table tbody tr.dwui-selected) {
  background: var(--dwui-background-data-table-row-selected, light-dark(#fff3b0, #5a4a00));
}

:where(.dwui-data-table-no-data td) {
  padding: 10px 0;
  color: var(--dwui-color-text-data-table-no-data, light-dark(#808080, #a0a0a0));
  text-align: center;
  cursor: default;
}

:where(.dwui-data-table-loading) {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--dwui-overlay-color-loading, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.45)));
}

:where(.dwui-data-table-loading-spinner) {
  width: var(--dwui-size-loading-spinner, 40px);
  height: var(--dwui-size-loading-spinner, 40px);
  border: 4px solid var(--dwui-border-color-loading-spinner, rgba(255, 255, 255, 0.4));
  border-top-color: var(--dwui-border-color-loading-spinner-accent, #ffffff);
  border-radius: 50%;
  animation: dwui-data-table-loading-spin 0.8s linear infinite;
}

@keyframes dwui-data-table-loading-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
