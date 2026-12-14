<!--
値をクリップボードにコピーするボタン
copiedMessage を指定すると、コピーした後に snackbar で知らせる
-->
<template>
  <span
    role="button"
    class="dwui-copy-button"
    :tabindex="props.disabled ? undefined : 0"
    :aria-disabled="props.disabled || undefined"
    :aria-label="slots.default ? undefined : resolveLibraryText('dwui.copy-button.copy', props.label)"
    @click="onClickCopy"
    @keydown.enter.prevent="onClickCopy"
    @keydown.space.prevent="onClickCopy"
  >
    <slot>
      <SvgMemo />
    </slot>
  </span>
</template>

<script setup lang="ts">
import { SvgMemo } from '@digitalwalletcorp/vue-svg-icons';
import { useLabelResolver } from '@/helpers/label';
import { useSnackbar } from '@/helpers/snackbar';
import type { LabelText } from '@/helpers/label';

export interface Props {
  /** コピーする値。関数を渡すとクリック時に呼び出して値を得る */
  value: string | number | (() => string | number);
  /** trueの場合、ボタンを無効にする */
  disabled?: boolean;
  /** ボタンの読み上げ名。スロットで文字を渡したときは使わない */
  label?: LabelText;
  /** コピーした後に snackbar で表示する文字。未指定なら表示しない */
  copiedMessage?: LabelText;
  /** copiedMessage の snackbar が自動で閉じるまでの時間(ミリ秒) */
  copiedDuration?: number;
}
const props = withDefaults(defineProps<Props>(), {
  label: undefined,
  copiedMessage: undefined,
  copiedDuration: 5000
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

const { showSnackbar } = useSnackbar();
const { resolveLibraryText } = useLabelResolver();

const onClickCopy = async () => {
  if (props.disabled) {
    return;
  }
  const value = String(typeof props.value === 'function' ? props.value() : props.value);
  try {
    await navigator.clipboard.writeText(value);
  } catch (error) {
    emit('emit:error', error);
    return;
  }
  emit('emit:copy', value);
  if (props.copiedMessage) {
    showSnackbar(props.copiedMessage, { duration: props.copiedDuration });
  }
};
</script>

<style>
/* flexアイテムになったアイコンにはvertical-alignが効かないため、アイコンが行の中でvertical-alignにより縦位置を決められるようinline-blockにする */
:where(.dwui-copy-button) {
  display: inline-block;
  padding: 0.17em;
  border-radius: 4px;
  line-height: 0;
  cursor: pointer;
  user-select: none;
}

:where(.dwui-copy-button:not([aria-disabled='true']):hover) {
  background: var(--dwui-background-copy-button-hover, light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)));
}

:where(.dwui-copy-button:not([aria-disabled='true']):active) {
  transform: translate(1px, 1px);
}

:where(.dwui-copy-button[aria-disabled='true']) {
  opacity: 0.4;
  cursor: not-allowed;
}

:where(.dwui-copy-button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
