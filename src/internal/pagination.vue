<!--
ページネーション
現在ページを中心に maxPagination 個のページ番号と、先頭・前・前ブロック・次ブロック・次・末尾のボタン、ページ番号の選択を表示する。
-->
<template>
  <div class="dwui-pagination">
    <ul class="dwui-pagination-list">
      <li>
        <button
          type="button"
          :disabled="current <= 1"
          :aria-label="props.labels.firstPage"
          :title="props.labels.firstPage"
          data-test-pagination-btn-head
          @click="onClickPage(1)"
        >
          <SvgChevronDouble
            direction="left"
            size="1em"
            :stroke-width="8"
          />
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="current <= 1"
          :aria-label="props.labels.previousPage"
          :title="props.labels.previousPage"
          data-test-pagination-btn-previous
          @click="onClickPage(current - 1)"
        >
          <SvgChevron
            direction="left"
            size="1em"
            :stroke-width="8"
          />
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="pages.length === 0 || pages[0] === 1"
          :aria-label="props.labels.previousPages"
          :title="props.labels.previousPages"
          data-test-pagination-btn-previous-block
          @click="onClickBlock(-1)"
        >
          <SvgBlackArrow
            direction="left"
            size="1em"
          />
        </button>
      </li>
      <li
        v-for="page in pages"
        :key="page"
      >
        <button
          type="button"
          class="dwui-pagination-page"
          :class="{ 'dwui-current': page === current }"
          :aria-current="page === current ? 'page' : undefined"
          data-test-pagination-anchor
          @click="onClickPage(page)"
        >
          {{ page }}
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="pages.length === 0 || pages[pages.length - 1] === last"
          :aria-label="props.labels.nextPages"
          :title="props.labels.nextPages"
          data-test-pagination-btn-next-block
          @click="onClickBlock(1)"
        >
          <SvgBlackArrow
            direction="right"
            size="1em"
          />
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="last <= current"
          :aria-label="props.labels.nextPage"
          :title="props.labels.nextPage"
          data-test-pagination-btn-next
          @click="onClickPage(current + 1)"
        >
          <SvgChevron
            direction="right"
            size="1em"
            :stroke-width="8"
          />
        </button>
      </li>
      <li>
        <button
          type="button"
          :disabled="last <= current"
          :aria-label="props.labels.lastPage"
          :title="props.labels.lastPage"
          data-test-pagination-btn-last
          @click="onClickPage(last)"
        >
          <SvgChevronDouble
            direction="right"
            size="1em"
            :stroke-width="8"
          />
        </button>
      </li>
    </ul>
    <label
      v-if="props.showPageSelect"
      class="dwui-pagination-select"
    >
      <span>{{ props.labels.pageNumber }}</span>
      <select
        :value="current"
        :disabled="last <= 1"
        data-test-page-number
        @pointerenter="onPointerEnterSelect"
        @pointerleave="onPointerLeaveSelect"
        @focus="onFocusSelect"
        @blur="onBlurSelect"
        @change="onChangePage"
      >
        <option
          v-for="page in pageOptions"
          :key="page"
          :value="page"
        >
          {{ page }} ({{ (page - 1) * props.limit + 1 }} - {{ Math.min(page * props.limit, props.totalCount) }})
        </option>
      </select>
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { DataTableResolvedLabels } from '@/helpers/data-table';
import { SvgBlackArrow, SvgChevron, SvgChevronDouble } from '@digitalwalletcorp/vue-svg-icons';

interface Props {
  /** 現在ページ(1起点) */
  current: number;
  /** 総件数 */
  totalCount: number;
  /** 1ページあたりの件数 */
  limit: number;
  /** 並べるページ番号の最大数 */
  maxPagination: number;
  /** ページ番号の選択を表示するか */
  showPageSelect: boolean;
  /** 表示する文言 */
  labels: DataTableResolvedLabels;
}
const props = defineProps<Props>();

interface Emits {
  (e: 'emit:changePage', page: number): void;
}
const emit = defineEmits<Emits>();

const last = computed((): number => {
  return Math.ceil(props.totalCount / props.limit);
});

/** 現在ページを 1 〜 last に収めた値 */
const current = computed((): number => {
  return Math.min(Math.max(props.current, 1), last.value);
});

/** ページ番号の選択に全ページを並べているか。ページ数が多いと option の生成が重いため、操作するときだけ並べる */
const expanded = ref(false);

/** ページ番号の選択に並べるページ。閉じている間は現在ページだけにして表示値を保つ */
const pageOptions = computed((): number[] => {
  if (last.value < 1) {
    return [];
  }
  if (!expanded.value) {
    return [current.value];
  }
  return Array.from({ length: last.value }, (_, i) => i + 1);
});

/** 現在ページを中心に並べるページ番号。端に寄ったときは反対側へ伸ばす */
const pages = computed((): number[] => {
  if (last.value < 1) {
    return [];
  }
  const start = Math.min(
    Math.max(current.value - Math.floor((props.maxPagination - 1) / 2), 1),
    Math.max(last.value - props.maxPagination + 1, 1)
  );
  const end = Math.min(start + props.maxPagination - 1, last.value);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
});

const onClickPage = (page: number): void => {
  if (page !== props.current) {
    emit('emit:changePage', page);
  }
};

/**
 * 表示しているページ番号の隣のブロックへ移動する。移動先はそのブロックの中央のページ
 *
 * @param {-1 | 1} direction -1 なら前のブロック、1 なら次のブロック
 */
const onClickBlock = (direction: -1 | 1): void => {
  let start: number;
  if (direction < 0) {
    start = Math.max(pages.value[0] - props.maxPagination, 1);
  } else {
    const end = Math.min(pages.value[pages.value.length - 1] + props.maxPagination, last.value);
    start = end - props.maxPagination + 1;
  }
  onClickPage(start + Math.round((props.maxPagination - 1) / 2));
};

const onChangePage = (event: Event): void => {
  onClickPage(Number((event.target as HTMLSelectElement).value));
};

// クリックで開く前に option が揃っているように、ポインタが乗った時点で並べる
const onPointerEnterSelect = (): void => {
  expanded.value = true;
};

// 開いたリストは select の外にあるため、フォーカスがある間(開いている可能性がある間)は畳まない
const onPointerLeaveSelect = (event: PointerEvent): void => {
  if (document.activeElement !== event.currentTarget) {
    expanded.value = false;
  }
};

const onFocusSelect = (): void => {
  expanded.value = true;
};

const onBlurSelect = (): void => {
  expanded.value = false;
};
</script>

<style>
:where(.dwui-pagination) {
  display: flex;
  align-items: center;
  gap: 0.67em;
  white-space: nowrap;
}

:where(.dwui-pagination-list) {
  display: flex;
  /* ボタンをコントロール行の高さまで伸ばす */
  align-self: stretch;
  align-items: stretch;
  gap: 0.25em;
  margin: 0;
  padding: 0;
  list-style: none;
}

:where(.dwui-pagination-list li) {
  display: flex;
}

:where(.dwui-pagination-list button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  /* 高さは行にそろえ、幅は高さと同じにして正方形にする */
  aspect-ratio: 1;
  padding: 0;
  border: 1px solid var(--dwui-border-color-pagination-button, light-dark(#d3d3d3, #5a5a5a));
  border-radius: 3px;
  background: var(--dwui-background-pagination-button, light-dark(#fafafa, #2a2a2a));
  color: var(--dwui-color-text-pagination-button, inherit);
  font: inherit;
  line-height: 1;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

:where(.dwui-pagination-list button:disabled) {
  opacity: 0.4;
  cursor: not-allowed;
}

:where(.dwui-pagination-list button:not(:disabled, .dwui-current):hover) {
  background: var(--dwui-background-pagination-button-hover, light-dark(#46e2f7, #1f7a86));
}

:where(.dwui-pagination-list .dwui-current) {
  background: var(--dwui-background-pagination-button-current, linear-gradient(rgba(78, 221, 231, 0.7), rgba(34, 162, 172, 0.7)));
  color: var(--dwui-color-text-pagination-button-current, inherit);
  cursor: default;
}

:where(.dwui-pagination-list button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-pagination-select) {
  display: inline-flex;
  align-self: stretch;
  align-items: center;
  gap: 0.33em;
}

:where(.dwui-pagination-select select) {
  align-self: stretch;
}
</style>
