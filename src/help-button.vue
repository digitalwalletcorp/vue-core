<!--
ヘルプボタン
クリックするとスロットの中身をボタンの近くにポップオーバーで表示する。
外側のクリック、または Esc で閉じる。
-->
<template>
  <button
    ref="refButton"
    type="button"
    class="dwui-help-button"
    :aria-label="resolveLibraryText('dwui.help-button.help', props.label)"
    v-bind="attrs"
  >
    <slot name="icon">
      <SvgQuestion />
    </slot>
  </button>
  <AnchoredPopover
    ref="refPopover"
    class="dwui-help-button-popover"
    mode="auto"
    :anchor="refButton"
    :placement="props.placement"
    :arrow="props.arrow"
    @emit:open="emit('emit:open')"
    @emit:close="emit('emit:close')"
  >
    <slot />
  </AnchoredPopover>
</template>

<script setup lang="ts">
import { onMounted, ref, useAttrs } from 'vue';
import { SvgQuestion } from '@digitalwalletcorp/vue-svg-icons';
import AnchoredPopover from '@/internal/anchored-popover.vue';
import { useLabelResolver } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import type { PopoverPlacement } from '@/internal/anchored-position';

// ルートが button と パネルの2つなので、属性は button に明示的に渡す
defineOptions({ inheritAttrs: false });

export interface Props {
  /** ボタンに対するパネルの表示位置。収まらないときは反対側に出す */
  placement?: PopoverPlacement;
  /** ボタンを指す矢印をパネルに付ける */
  arrow?: boolean;
  /** ボタンの読み上げ名。aria-label 属性を渡したときはそちらが優先される */
  label?: LabelText;
}
const props = withDefaults(defineProps<Props>(), {
  placement: 'bottom-start',
  arrow: false,
  label: undefined
});

export interface Emits {
  (e: 'emit:open'): void;
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

const { resolveLibraryText } = useLabelResolver();

export interface Slots {
  /** ボタンのアイコン */
  icon?(): unknown;
  /** パネルに表示する中身 */
  default?(): unknown;
}
defineSlots<Slots>();

const attrs = useAttrs();

const refButton = ref<HTMLButtonElement>();
const refPopover = ref<InstanceType<typeof AnchoredPopover>>();

onMounted(() => {
  // ボタンをパネルの invoker にする。クリックでの開閉、外側クリックの判定、Esc で閉じた後のフォーカスの戻りをブラウザに任せる
  const panel = refPopover.value?.element;
  if (refButton.value && panel) {
    refButton.value.popoverTargetElement = panel;
  }
});
</script>

<style>
:where(.dwui-help-button) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  vertical-align: middle;
  padding: 0.17em;
  border: none;
  border-radius: 4px;
  background-color: transparent;
  background-image: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

:where(.dwui-help-button:not(:disabled):hover) {
  background: var(--dwui-background-help-button-hover, light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)));
}

:where(.dwui-help-button:not(:disabled):active) {
  transform: translate(1px, 1px);
}

:where(.dwui-help-button:disabled) {
  opacity: 0.4;
  cursor: not-allowed;
}

:where(.dwui-help-button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-help-button-popover) {
  --dwui-max-width-anchored-popover: var(--dwui-max-width-help-button-popover, calc(100vw - 16px));
  --dwui-max-height-anchored-popover: var(--dwui-max-height-help-button-popover, calc(100vh - 16px));
  --dwui-padding-anchored-popover: var(--dwui-padding-help-button-popover, 0.67em 1em);
  --dwui-border-color-anchored-popover: var(--dwui-border-color-help-button-popover, light-dark(#8f8f8f, #6b6f76));
  --dwui-radius-anchored-popover: var(--dwui-radius-help-button-popover, 4px);
  --dwui-background-anchored-popover: var(--dwui-background-help-button-popover, Canvas);
  --dwui-background-anchored-popover-arrow: var(--dwui-background-help-button-popover-arrow, var(--dwui-background-help-button-popover, Canvas));
  --dwui-color-text-anchored-popover: var(--dwui-color-text-help-button-popover, CanvasText);
  --dwui-box-shadow-anchored-popover: var(--dwui-box-shadow-help-button-popover, 0 2px 8px rgba(0, 0, 0, 0.25));
}
</style>
