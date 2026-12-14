<!--
オーバーレイボックス
画面全体に暗幕を掛け、その上に見出しと閉じるボタンの付いたウィンドウを表示する。
閉じるボタン・Esc・暗幕のクリック(closeOnBackdrop)で閉じる。ウィンドウはドラッグで移動でき、右下のつまみでリサイズできる。
中に置いた要素が body 直下に描画するツールチップやドロップダウンを隠さないよう、<dialog> の最前面表示ではなく z-index で前面に出す。
FloatingComponent とは開いた順に重なり、後から開いたものが前面に出る。
-->
<template>
  <Transition
    name="dwui-overlay-box-fade"
    @after-leave="onAfterLeaveOverlayBox"
  >
    <div
      v-if="open"
      class="dwui-overlay-box"
      :style="{ '--dwui-order-window': order }"
    >
      <div
        class="dwui-overlay-box-backdrop"
        @click="onClickBackdrop"
      />
      <MovableWindow
        ref="refWindow"
        class="dwui-overlay-box-container"
        name="dwui-overlay-box"
        tabindex="-1"
        :drag-mode="props.dragMode"
        :loading="props.loading"
        :close-label="resolveLibraryText('dwui.overlay-box.close', props.closeLabel)"
        clamp-bottom
        @keydown="onKeydownWindow"
        @emit:close="onCloseWindow"
      >
        <template #title>
          <slot name="title">
            {{ resolveLabel(props.title) }}
          </slot>
        </template>
        <slot />
      </MovableWindow>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import MovableWindow from '@/internal/movable-window.vue';
import { useLabelResolver } from '@/helpers/label';
import { openedOverlayBoxes } from '@/helpers/overlay-box';
import { bringWindowToFront, releaseWindowOrder } from '@/internal/window-control';
import type { LabelText } from '@/helpers/label';
import type { MovableWindowDragMode } from '@/internal/window-control';

export interface Props {
  /** 見出し。title スロットで差し替えられる */
  title?: LabelText;
  /** ドラッグで移動するときに掴む範囲。body はウィンドウ全体、header は見出しだけ。未指定なら移動できない */
  dragMode?: MovableWindowDragMode;
  /** 暗幕のクリックで閉じる */
  closeOnBackdrop?: boolean;
  /** ウィンドウに暗幕とスピナーを重ね、中身を操作できなくする */
  loading?: boolean;
  /** 閉じるボタンの読み上げ名 */
  closeLabel?: LabelText;
}
const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  dragMode: undefined,
  closeOnBackdrop: false,
  loading: false,
  closeLabel: undefined
});

export interface Emits {
  /** 閉じるアニメーションが終わり、ボックスが取り除かれた */
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

export interface Slots {
  /** 見出し */
  title?(): unknown;
  /** ウィンドウに表示する中身 */
  default?(): unknown;
}
defineSlots<Slots>();

/** 表示するか。閉じる操作で false になる */
const open = defineModel<boolean>('open', { default: false });

const { resolveLabel, resolveLibraryText } = useLabelResolver();

const refWindow = ref<InstanceType<typeof MovableWindow>>();
const order = ref(0);

const boxKey = Symbol('dwui-overlay-box');
let previousFocus: HTMLElement | null = null;

const onClickBackdrop = (): void => {
  if (props.closeOnBackdrop) {
    open.value = false;
  }
};

const onCloseWindow = (): void => {
  open.value = false;
};

/**
 * ウィンドウにフォーカスがある間、Esc で閉じる。
 * 中に置いた要素が dispatchEvent で発行した Escape、IME の変換を取り消す Esc、
 * 中に置いた <dialog> に向けた Esc では閉じない
 */
const onKeydownWindow = (event: KeyboardEvent): void => {
  if (event.key !== 'Escape' || !event.isTrusted || event.isComposing) {
    return;
  }
  if (event.target instanceof Element && event.target.closest('dialog')) {
    return;
  }
  // テンプレートで box の中に置いた box の Esc は外側にもバブルするため、最後に開いた box だけが閉じる
  if (openedOverlayBoxes.at(-1) === boxKey) {
    open.value = false;
  }
};

const onAfterLeaveOverlayBox = (): void => {
  emit('emit:close');
};

const removeFromOpenedBoxes = (): void => {
  releaseWindowOrder(order);
  const index = openedOverlayBoxes.indexOf(boxKey);
  if (0 <= index) {
    openedOverlayBoxes.splice(index, 1);
  }
};

const activate = (): void => {
  bringWindowToFront(order);
  const movable = refWindow.value;
  const rect = movable?.element?.getBoundingClientRect();
  if (movable) {
    movable.position.x = (window.innerWidth - (rect?.width || 0)) / 2;
    // 画面より高いときに見出しが上に隠れて掴めなくならないよう、上端は画面内に収める
    movable.position.y = Math.max(0, (window.innerHeight - (rect?.height || 0)) / 2);
  }
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  movable?.element?.focus();
  openedOverlayBoxes.push(boxKey);
};

const deactivate = (): void => {
  refWindow.value?.teardown();
  removeFromOpenedBoxes();
  if (previousFocus?.isConnected) {
    previousFocus.focus();
  }
  previousFocus = null;
};

onMounted(() => {
  if (open.value) {
    activate();
  }
});

onBeforeUnmount(() => {
  removeFromOpenedBoxes();
});

watch(open, (newValue) => {
  if (newValue) {
    activate();
  } else {
    deactivate();
  }
}, { flush: 'post' });
</script>

<style>
:where(html:has(.dwui-overlay-box), html:has(.dwui-overlay-box) > body) {
  overflow: hidden;
}

:where(.dwui-overlay-box) {
  position: fixed;
  inset: 0;
  z-index: calc(var(--dwui-z-index-overlay-box, 5000) + var(--dwui-order-window, 0));
}

:where(.dwui-overlay-box-backdrop) {
  position: absolute;
  inset: 0;
  background: var(--dwui-background-overlay-box-backdrop, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
}

:where(.dwui-overlay-box-container) {
  --dwui-border-color-movable-window: var(--dwui-border-color-overlay-box, light-dark(#8f8f8f, #6b6f76));
  --dwui-radius-movable-window: var(--dwui-radius-overlay-box, 4px);
  --dwui-background-movable-window: var(--dwui-background-overlay-box, Canvas);
  --dwui-color-text-movable-window: var(--dwui-color-text-overlay-box, CanvasText);
  --dwui-box-shadow-movable-window: var(--dwui-box-shadow-overlay-box, 0 2px 8px rgba(0, 0, 0, 0.33));
  --dwui-padding-movable-window-header: var(--dwui-padding-overlay-box-header, 0.17em 0.33em);
  --dwui-background-movable-window-header: var(--dwui-background-overlay-box-header, transparent);
  --dwui-color-text-movable-window-header: var(--dwui-color-text-overlay-box-header, inherit);
  --dwui-background-movable-window-close-button-hover: var(--dwui-background-overlay-box-close-button-hover, light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)));
  --dwui-padding-movable-window-body: var(--dwui-padding-overlay-box-body, 0.4em);
  --dwui-color-text-movable-window-resizer: var(--dwui-color-text-overlay-box-resizer, GrayText);
  --dwui-background-movable-window-loading: var(--dwui-background-overlay-box-loading, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
  --dwui-size-movable-window-spinner: var(--dwui-size-overlay-box-spinner, 100px);
  --dwui-border-color-movable-window-spinner: var(--dwui-border-color-overlay-box-spinner, light-dark(rgba(0, 0, 0, 0.15), rgba(255, 255, 255, 0.2)));
  --dwui-border-color-movable-window-spinner-accent: var(--dwui-border-color-overlay-box-spinner-accent, light-dark(rgba(47, 90, 74, 0.8), rgba(140, 200, 170, 0.8)));
}

:where(.dwui-overlay-box-fade-enter-active, .dwui-overlay-box-fade-leave-active) {
  transition: opacity 0.25s ease;
}

:where(.dwui-overlay-box-fade-enter-from, .dwui-overlay-box-fade-leave-to) {
  opacity: 0;
}
</style>
