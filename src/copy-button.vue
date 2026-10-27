<!--
値をクリップボードにコピーするボタン
-->
<template>
  <button
    type="button"
    class="dwui-copy-button"
    :aria-label="slots.default ? undefined : props.label"
    @click="onClickCopy"
  >
    <slot>
      <SvgMemo />
    </slot>
  </button>
</template>

<script setup lang="ts">
import { SvgMemo } from '@digitalwalletcorp/vue-svg-icons';

export interface Props {
  /** コピーする値。関数を渡すとクリック時に呼び出して値を得る */
  value: string | number | (() => string | number);
  /** ボタンの読み上げ名。スロットで文字を渡したときは使わない */
  label?: string;
}
const props = withDefaults(defineProps<Props>(), {
  label: 'Copy'
});

export interface Emits {
  /** コピーに成功したときに、コピーした文字列を発行する */
  (e: 'emit:copy', value: string): void;
  /** コピーに失敗したときに、原因のエラーを発行する */
  (e: 'emit:error', error: unknown): void;
}
const emit = defineEmits<Emits>();

export interface Slots {
  /** ボタンの中身。未指定ならメモのアイコン */
  default?(): unknown;
}
const slots = defineSlots<Slots>();

const onClickCopy = async () => {
  const value = String(typeof props.value === 'function' ? props.value() : props.value);
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    emit('emit:error', error);
    return;
  }
  emit('emit:copy', value);
};
</script>

<style>
:where(.dwui-copy-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.17em;
  border: none;
  border-radius: 4px;
  background-color: transparent;
  background-image: none;
  color: inherit;
  font: inherit;
  line-height: 0;
  cursor: pointer;
}

:where(.dwui-copy-button:not(:disabled):hover) {
  background: var(--dwui-background-copy-button-hover, light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)));
}

:where(.dwui-copy-button:not(:disabled):active) {
  transform: translate(1px, 1px);
}

:where(.dwui-copy-button:disabled) {
  opacity: 0.4;
  cursor: not-allowed;
}

:where(.dwui-copy-button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
