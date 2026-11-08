<!--
文字列の中で語に一致した部分を mark タグで強調して表示する
-->
<template>
  <span class="dwui-highlight-text">
    <template
      v-for="(part, i) in parts"
      :key="i"
    >
      <mark v-if="part.match">{{ part.text }}</mark>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';

export interface Props {
  /** 表示する文字列 */
  text?: string | null;
  /** 強調する語。一致した部分をすべて強調する。空の場合は text をそのまま表示する */
  word?: string | null;
  /** true の場合、大文字小文字を区別しない デフォルト false */
  ignoreCase?: boolean;
}
const props = defineProps<Props>();

const parts = computed(() => {
  const text = props.text ?? '';
  if (!props.word) {
    return [{ text, match: false }];
  }
  // 語に含まれる正規表現の記号は文字として扱う
  const pattern = props.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // キャプチャグループで分割すると、奇数番目の要素が一致した部分になる
  return text
    .split(new RegExp(`(${pattern})`, props.ignoreCase ? 'i' : ''))
    .map((part, i) => ({
      text: part,
      match: i % 2 === 1
    }));
});
</script>

<style>
:where(.dwui-highlight-text > mark) {
  background: var(--dwui-background-highlight, Mark);
  color: var(--dwui-color-text-highlight, MarkText);
}
</style>
