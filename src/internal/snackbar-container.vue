<!--
snackbar の表示領域
画面の上端または下端に固定し、snackbar を placement の側に寄せて並べる。
direction が overlap なら同じ位置に重ねて新しいものを前面に出し、column なら縦に積み、row なら横に並べて端で折り返す。
clearable の snackbar があるときは、先頭(overlap では重ねた snackbar の横)に一括消去ボタンを置く。
showSnackbar から body 直下に描画して使う。
-->
<template>
  <TransitionGroup
    tag="div"
    name="dwui-snackbar-fade"
    class="dwui-snackbar-container"
    :class="containerClasses"
    role="status"
    @after-leave="emit('emit:afterLeave')"
  >
    <button
      v-if="clearLabel != null"
      key="clear"
      type="button"
      class="dwui-snackbar-clear-button"
      :aria-label="clearLabel"
      :title="clearLabel"
      @click="emit('emit:clear')"
    >
      <SvgWastebasket />
    </button>
    <button
      v-for="item of items"
      :key="item.id"
      type="button"
      class="dwui-snackbar"
      :class="item.class"
      :style="item.style"
      :title="item.message"
      @click="emit('emit:close', item.id)"
    >
      <span
        v-if="item.title || item.label"
        class="dwui-snackbar-header"
      >
        <span
          v-if="item.title"
          class="dwui-snackbar-title"
        >
          {{ item.title }}
        </span>
        <span
          v-if="item.label"
          class="dwui-snackbar-label"
        >
          {{ item.label }}
        </span>
      </span>
      <span class="dwui-snackbar-message">
        {{ item.message }}
      </span>
      <span
        v-if="item.timestamp"
        class="dwui-snackbar-timestamp"
      >
        {{ item.timestamp }}
      </span>
    </button>
  </TransitionGroup>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { SvgWastebasket } from '@digitalwalletcorp/vue-svg-icons';
import { useLabelResolver } from '@/helpers/label';
import type { SnackbarDirection, SnackbarItem, SnackbarPlacement } from '@/helpers/snackbar';

interface Props {
  /** 表示する位置 */
  placement: SnackbarPlacement;
  /** 同じ表示領域に並べる向き */
  direction: SnackbarDirection;
  /** 表示する snackbar。古いものから順に並べる */
  items: SnackbarItem[];
}
const props = defineProps<Props>();

interface Emits {
  /** snackbar がクリックされた */
  (e: 'emit:close', id: number): void;
  /** 一括消去ボタンがクリックされた */
  (e: 'emit:clear'): void;
  /** 要素が閉じるアニメーションを終えて取り除かれた */
  (e: 'emit:afterLeave'): void;
}
const emit = defineEmits<Emits>();

const { resolveLabel, resolveLibraryText } = useLabelResolver();

const containerClasses = computed(() => {
  const [vertical, horizontal = 'center'] = props.placement.split('-');
  return [
    `dwui-snackbar-container-${vertical}`,
    `dwui-snackbar-container-${horizontal}`,
    `dwui-snackbar-container-${props.direction}`
  ];
});

/** 文字を解決した snackbar */
interface ResolvedSnackbarItem extends Omit<SnackbarItem, 'message' | 'title' | 'label' | 'clearLabel'> {
  message: string;
  title?: string;
  label?: string;
  clearLabel: string;
}

const items = computed((): ResolvedSnackbarItem[] => props.items.map((item) => ({
  ...item,
  message: resolveLabel(item.message),
  title: item.title == null ? undefined : resolveLabel(item.title),
  label: item.label == null ? undefined : resolveLabel(item.label),
  clearLabel: resolveLibraryText('dwui.snackbar.clear-all', item.clearLabel)
})));

/** 一括消去ボタンの読み上げ名。clearable の snackbar のうち最も新しいものの値を使い、無ければボタンを出さない */
const clearLabel = computed(() => items.value.filter((item) => item.clearable).at(-1)?.clearLabel);
</script>

<style>
:where(.dwui-snackbar-container) {
  position: fixed;
  right: 0;
  left: 0;
  z-index: var(--dwui-z-index-snackbar, 7000);
  display: flex;
  gap: var(--dwui-gap-snackbar-container, 0.33em);
  box-sizing: border-box;
  padding: var(--dwui-padding-snackbar-container, 0.33em);
  /* 領域は画面の幅いっぱいに広がるため、snackbar の無いところでは背面のページを操作できるようにする */
  pointer-events: none;
}

:where(.dwui-snackbar-container > *) {
  pointer-events: auto;
}

:where(.dwui-snackbar-container-top) {
  top: 0;
}

:where(.dwui-snackbar-container-bottom) {
  bottom: 0;
}

:where(.dwui-snackbar-container-overlap) {
  display: grid;
  grid-template-columns: auto auto;
  column-gap: 0;
  align-items: center;
  justify-content: center;
}

:where(.dwui-snackbar-container-overlap.dwui-snackbar-container-start) {
  justify-content: start;
}

:where(.dwui-snackbar-container-overlap.dwui-snackbar-container-end) {
  justify-content: end;
}

/* 全件を同じセルに置く。DOM で後ろにある新しい snackbar が前面に描かれる */
:where(.dwui-snackbar-container-overlap > .dwui-snackbar) {
  grid-area: 1 / 2;
}

:where(.dwui-snackbar-container-overlap > .dwui-snackbar-clear-button) {
  grid-area: 1 / 1;
  margin-right: var(--dwui-gap-snackbar-container, 0.33em);
}

:where(.dwui-snackbar-container-column) {
  flex-direction: column;
  align-items: center;
}

:where(.dwui-snackbar-container-column.dwui-snackbar-container-start) {
  align-items: flex-start;
}

:where(.dwui-snackbar-container-column.dwui-snackbar-container-end) {
  align-items: flex-end;
}

:where(.dwui-snackbar-container-row) {
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
}

:where(.dwui-snackbar-container-row.dwui-snackbar-container-start) {
  justify-content: flex-start;
}

:where(.dwui-snackbar-container-row.dwui-snackbar-container-end) {
  justify-content: flex-end;
}

:where(.dwui-snackbar) {
  display: block;
  box-sizing: border-box;
  width: var(--dwui-width-snackbar, 300px);
  max-width: 100%;
  padding: var(--dwui-padding-snackbar, 0.5em 0.67em);
  border: none;
  border-radius: var(--dwui-radius-snackbar, 0);
  background: var(--dwui-background-snackbar, #323232);
  color: var(--dwui-color-text-snackbar, #ffffff);
  box-shadow: var(--dwui-box-shadow-snackbar, 4px 4px 3px 0 rgba(0, 0, 0, 0.25));
  font: inherit;
  text-align: left;
  cursor: pointer;
}

:where(.dwui-snackbar:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-snackbar-header) {
  display: flex;
  gap: 0.67em;
  color: var(--dwui-color-text-snackbar-header, #d3d3d3);
  font-size: 0.8em;
}

:where(.dwui-snackbar-label) {
  margin-left: auto;
}

:where(.dwui-snackbar-message) {
  display: block;
  padding-left: 0.33em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:where(.dwui-snackbar-timestamp) {
  display: block;
  color: var(--dwui-color-text-snackbar-timestamp, #d3d3d3);
  font-size: 0.8em;
  text-align: right;
}

:where(.dwui-snackbar-clear-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.17em;
  border: none;
  border-radius: 4px;
  background-color: transparent;
  background-image: none;
  color: var(--dwui-color-text-snackbar-clear-button, inherit);
  font: inherit;
  cursor: pointer;
}

:where(.dwui-snackbar-clear-button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-snackbar-fade-enter-active, .dwui-snackbar-fade-leave-active) {
  transition: opacity 0.5s ease;
}

:where(.dwui-snackbar-fade-enter-from, .dwui-snackbar-fade-leave-to) {
  opacity: 0;
}
</style>
