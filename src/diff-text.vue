<!--
2つの文字列を1文字ずつ比較し、追加・削除・一致の部分を色分けして表示する
-->
<template>
  <span class="dwui-diff-text">
    <!-- 開始タグと文字の間で改行すると、文字の前後に空白が入って差分の表示が崩れるため v-text で描画する -->
    <span
      v-for="(segment, i) in segments"
      :key="i"
      :class="`dwui-diff-text-${segment.type}`"
      v-text="segment.value"
    />
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { diffChars } from 'diff';

export interface Props {
  /** 比較の元にする文字列。null, undefined は空文字として扱う */
  before?: string | null;
  /** 比較する文字列。null, undefined は空文字として扱う */
  after?: string | null;
  /** true の場合、大文字小文字を区別せずに比較する デフォルト false */
  ignoreCase?: boolean;
}
const props = defineProps<Props>();

const segments = computed(() => diffChars(props.before ?? '', props.after ?? '', { ignoreCase: props.ignoreCase }).map(change => ({
  type: change.added ? 'added' : change.removed ? 'removed' : 'same',
  value: change.value
})));
</script>

<style>
:where(.dwui-diff-text > .dwui-diff-text-added) {
  color: var(--dwui-color-text-diff-added, light-dark(#006400, rgb(121, 227, 121)));
}

:where(.dwui-diff-text > .dwui-diff-text-removed) {
  color: var(--dwui-color-text-diff-removed, light-dark(#ff0000, rgb(222, 109, 109)));
}

:where(.dwui-diff-text > .dwui-diff-text-same) {
  color: var(--dwui-color-text-diff-same, light-dark(#838383, #808080));
}
</style>
