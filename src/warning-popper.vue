<!--
警告ポップアップ
アイコンにマウスを載せている、またはフォーカスしている間だけ警告文を表示する。
-->
<template>
  <IconPopper
    class="dwui-warning-popper"
    popover-class="dwui-warning-popper-popover"
    :placement="props.placement"
    :arrow="props.arrow"
    :label="resolveLibraryText('dwui.warning-popper.warning', props.label)"
    @emit:open="emit('emit:open')"
    @emit:close="emit('emit:close')"
  >
    <template #icon>
      <slot name="icon">
        <SvgWarningSign />
      </slot>
    </template>
    <slot />
  </IconPopper>
</template>

<script setup lang="ts">
import { SvgWarningSign } from '@digitalwalletcorp/vue-svg-icons';
import IconPopper from '@/internal/icon-popper.vue';
import { useLabelResolver } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import type { PopoverPlacement } from '@/internal/anchored-position';

export interface Props {
  /** アイコンに対するパネルの表示位置。収まらないときは反対側に出す */
  placement?: PopoverPlacement;
  /** アイコンを指す矢印をパネルに付ける */
  arrow?: boolean;
  /** アイコンの読み上げ名 */
  label?: LabelText;
}
const props = withDefaults(defineProps<Props>(), {
  placement: 'right',
  arrow: true,
  label: undefined
});

export interface Emits {
  (e: 'emit:open'): void;
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

const { resolveLibraryText } = useLabelResolver();

export interface Slots {
  /** アイコン */
  icon?(): unknown;
  /** パネルに表示する中身 */
  default?(): unknown;
}
defineSlots<Slots>();
</script>

<style>
:where(.dwui-warning-popper-popover) {
  --dwui-max-width-anchored-popover: var(--dwui-max-width-warning-popper, calc(100vw - 16px));
  --dwui-max-height-anchored-popover: var(--dwui-max-height-warning-popper, calc(100vh - 16px));
  --dwui-padding-anchored-popover: var(--dwui-padding-warning-popper, 0.67em 1em);
  --dwui-border-color-anchored-popover: var(--dwui-border-color-warning-popper, light-dark(#8f8f8f, #6b6f76));
  --dwui-radius-anchored-popover: var(--dwui-radius-warning-popper, 4px);
  --dwui-background-anchored-popover: var(--dwui-background-warning-popper, Canvas);
  --dwui-background-anchored-popover-arrow: var(--dwui-background-warning-popper-arrow, var(--dwui-background-warning-popper, Canvas));
  --dwui-color-text-anchored-popover: var(--dwui-color-text-warning-popper, CanvasText);
  --dwui-box-shadow-anchored-popover: var(--dwui-box-shadow-warning-popper, 0 2px 8px rgba(0, 0, 0, 0.25));
}
</style>
