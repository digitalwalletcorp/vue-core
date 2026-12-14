<!--
アイコンにマウスを載せている、またはフォーカスしている間だけ中身を表示する(HelpPopper / WarningPopper の共通部分)
パネルにポインタを移している間も開いたままにし、中のリンクや文字の選択を操作できるようにする。
タッチ端末ではタップで開閉し、外をタップすると閉じる。
-->
<template>
  <span
    ref="refTrigger"
    class="dwui-icon-popper"
    tabindex="0"
    :aria-label="props.label"
    :aria-describedby="panelId"
    v-bind="attrs"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @pointerdown="onPointerDown"
    @focus="onFocus"
    @blur="onBlur"
    @keydown.esc="onKeydownEsc"
  >
    <slot name="icon" />
  </span>
  <AnchoredPopover
    ref="refPopover"
    :id="panelId"
    class="dwui-icon-popper-popover"
    :class="props.popoverClass"
    role="tooltip"
    mode="manual"
    :anchor="refTrigger"
    :placement="props.placement"
    :arrow="props.arrow"
    @pointerenter="onPointerEnterPanel"
    @pointerleave="onPointerLeave"
    @emit:open="onOpen"
    @emit:close="onClose"
  >
    <slot />
  </AnchoredPopover>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, useAttrs, useId } from 'vue';
import AnchoredPopover from '@/internal/anchored-popover.vue';
import type { PopoverPlacement } from '@/internal/anchored-position';

// ルートがトリガーとパネルの2つなので、属性はトリガーに明示的に渡す
defineOptions({ inheritAttrs: false });

interface Props {
  /** アイコンに対するパネルの表示位置。収まらないときは反対側に出す */
  placement: PopoverPlacement;
  /** アイコンを指す矢印をパネルに付ける */
  arrow: boolean;
  /** パネルに付けるクラス。利用側のコンポーネントがパネルのスタイル変数を割り当てるのに使う */
  popoverClass: string;
  /** アイコンの読み上げ名。利用側が aria-label 属性を渡したときはそちらが優先される */
  label: string;
}
const props = defineProps<Props>();

interface Emits {
  (e: 'emit:open'): void;
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

const attrs = useAttrs();

const refTrigger = ref<HTMLElement>();
const refPopover = ref<InstanceType<typeof AnchoredPopover>>();
const open = ref(false);

// スクリーンリーダーがフォーカス時にパネルの文章を読み上げられるように、トリガーとパネルを aria-describedby で結ぶ
const panelId = useId();

// アイコンとパネルの隙間をポインタが横切る間に閉じないよう、閉じるのを少し待つ
const HIDE_DELAY = 150;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

const cancelHide = (): void => {
  if (hideTimer !== undefined) {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }
};

const show = (): void => {
  cancelHide();
  refPopover.value?.show();
};

const hide = (): void => {
  cancelHide();
  refPopover.value?.hide();
};

const scheduleHide = (): void => {
  cancelHide();
  hideTimer = setTimeout(() => {
    hideTimer = undefined;
    refPopover.value?.hide();
  }, HIDE_DELAY);
};

// タッチ端末ではトリガーとパネルの外をタップしたら閉じる
const onPointerDownOutside = (event: PointerEvent): void => {
  const target = event.target as Node;
  if (!refTrigger.value?.contains(target) && !refPopover.value?.element?.contains(target)) {
    hide();
  }
};

// タップ後にブラウザが互換のために発行するマウス系のイベントで開き直さないように、タッチはホバーとして扱わない
const onPointerEnter = (event: PointerEvent): void => {
  if (event.pointerType !== 'touch') {
    show();
  }
};

const onPointerLeave = (event: PointerEvent): void => {
  if (event.pointerType !== 'touch') {
    scheduleHide();
  }
};

const onPointerEnterPanel = (event: PointerEvent): void => {
  if (event.pointerType !== 'touch') {
    cancelHide();
  }
};

const onPointerDown = (event: PointerEvent): void => {
  if (event.pointerType === 'touch') {
    if (open.value) {
      hide();
    } else {
      show();
    }
  }
};

const onFocus = (): void => {
  show();
};

const onBlur = (): void => {
  hide();
};

const onKeydownEsc = (): void => {
  hide();
};

const onOpen = (): void => {
  open.value = true;
  document.addEventListener('pointerdown', onPointerDownOutside, true);
  emit('emit:open');
};

const onClose = (): void => {
  open.value = false;
  document.removeEventListener('pointerdown', onPointerDownOutside, true);
  emit('emit:close');
};

onBeforeUnmount(() => {
  cancelHide();
  document.removeEventListener('pointerdown', onPointerDownOutside, true);
});
</script>

<style>
:where(.dwui-icon-popper) {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  cursor: help;
}

:where(.dwui-icon-popper:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
