<!--
DataTable の上下に置くコントロール
ページネーション・総件数・1ページあたりの表示件数・ダウンロードボタンを並べる。
-->
<template>
  <div class="dwui-data-table-controls">
    <Pagination
      v-if="props.pagination"
      :current="props.current"
      :total-count="props.totalCount"
      :limit="props.limit"
      :max-pagination="props.maxPagination"
      :show-page-select="props.showPageSelect"
      :labels="props.labels"
      @emit:change-page="emit('emit:changePage', $event)"
    />
    <div class="dwui-data-table-tools">
      <span
        v-if="props.showTotal"
        class="dwui-data-table-total"
        data-test-total-count
      >
        <span>{{ props.labels.totalCount }}</span>
        <span class="dwui-data-table-total-count">{{ formattedTotalCount }}</span>
        <span>{{ props.labels.totalUnit }}</span>
      </span>
      <label
        v-if="props.showLimit"
        class="dwui-data-table-limit"
      >
        <span>{{ props.labels.limit }}</span>
        <input
          type="number"
          :value="props.limit"
          min="1"
          :max="props.maxLimit"
          step="1"
          data-test-view-count
          @change="onChangeLimit"
        >
      </label>
      <button
        v-if="props.showDownloadPage"
        type="button"
        :title="props.labels.downloadPage"
        :aria-label="props.labels.downloadPage"
        data-test-download-page
        @click="emit('emit:downloadPage')"
      >
        <SvgFolderDownload />
      </button>
      <button
        v-if="props.showDownloadAll"
        type="button"
        :title="props.labels.downloadAll"
        :aria-label="props.labels.downloadAll"
        data-test-download-all
        @click="emit('emit:downloadAll')"
      >
        <SvgCloudDownload />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { SvgCloudDownload, SvgFolderDownload } from '@digitalwalletcorp/vue-svg-icons';
import Pagination from '@/internal/pagination.vue';
import type { DataTableResolvedLabels } from '@/helpers/data-table';

interface Props {
  /** ページネーションを表示するか */
  pagination: boolean;
  /** 総件数を表示するか */
  showTotal: boolean;
  /** 1ページあたりの表示件数の入力を表示するか */
  showLimit: boolean;
  /** ページ番号の選択を表示するか */
  showPageSelect: boolean;
  /** ページダウンロードボタンを表示するか */
  showDownloadPage: boolean;
  /** 全件ダウンロードボタンを表示するか */
  showDownloadAll: boolean;
  /** 現在ページ */
  current: number;
  /** 1ページあたりの表示件数 */
  limit: number;
  /** 1ページあたりの表示件数の上限 */
  maxLimit: number;
  /** 並べるページ番号の最大数 */
  maxPagination: number;
  /** 総件数 */
  totalCount: number;
  /** 表示する文言 */
  labels: DataTableResolvedLabels;
  /** 総件数の整形。未指定なら en-US の桁区切り */
  formatTotalCount?: (count: number) => string;
}
const props = defineProps<Props>();

interface Emits {
  (e: 'emit:changePage', page: number): void;
  (e: 'emit:changeLimit', limit: number): void;
  (e: 'emit:downloadPage'): void;
  (e: 'emit:downloadAll'): void;
}
const emit = defineEmits<Emits>();

// 既定の書式は SSR とクライアントで同じ文字列になるよう、ロケールを固定する
const numberFormat = new Intl.NumberFormat('en-US');

const formattedTotalCount = computed((): string => {
  return props.formatTotalCount ? props.formatTotalCount(props.totalCount) : numberFormat.format(props.totalCount);
});

/**
 * 入力された表示件数を 1 〜 maxLimit に収めて通知する。入力欄にも収めた値を戻す
 */
const onChangeLimit = (event: Event): void => {
  const input = event.target as HTMLInputElement;
  const limit = Math.min(Math.max(Math.trunc(Number(input.value)) || 1, 1), props.maxLimit);
  input.value = String(limit);
  if (limit !== props.limit) {
    emit('emit:changeLimit', limit);
  }
};
</script>

<style>
:where(.dwui-data-table-controls) {
  display: flex;
  flex-wrap: wrap;
  /* ページネーションとツールを同じ高さにし、中のボタンをその高さまで伸ばす */
  align-items: stretch;
  justify-content: space-between;
  gap: 0.33em 0.67em;
  margin: 0.33em 0;
}

:where(.dwui-data-table-tools) {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.33em;
  margin-left: auto;
  white-space: nowrap;
}

:where(.dwui-data-table-total) {
  margin-right: 0.67em;
}

:where(.dwui-data-table-total-count) {
  margin: 0 0.5em;
  color: var(--dwui-color-text-data-table-total-count, inherit);
  font-weight: var(--dwui-font-weight-data-table-total-count, bold);
}

:where(.dwui-data-table-limit) {
  display: inline-flex;
  align-self: stretch;
  align-items: center;
  gap: 0.33em;
}

:where(.dwui-data-table-limit input) {
  align-self: stretch;
  width: 60px;
}

:where(.dwui-data-table-tools button) {
  display: inline-flex;
  align-self: stretch;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  /* 高さは行にそろえ、幅は高さと同じにして正方形にする */
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid var(--dwui-border-color-data-table-button, light-dark(#d3d3d3, #5a5a5a));
  border-radius: 3px;
  background: var(--dwui-background-data-table-button, light-dark(#fafafa, #2a2a2a));
  color: var(--dwui-color-text-data-table-button, inherit);
  font: inherit;
  cursor: pointer;
}

:where(.dwui-data-table-tools button svg) {
  /* アイコンはボタンの内側に対する比率で描く */
  width: auto;
  height: 85%;
}

:where(.dwui-data-table-tools button:hover) {
  background: var(--dwui-background-data-table-button-hover, light-dark(#e8e8e8, #3a3a3a));
}

:where(.dwui-data-table-tools button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
