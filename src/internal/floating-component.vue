<!--
フローティングコンポーネント
ページの上に、見出しと閉じるボタンの付いたウィンドウを浮かせて表示する。暗幕は掛けず、背面のページも操作できる。
位置はページ基準の絶対座標で決めるため、showFloatingComponent / showFloatingMessage から body 直下に描画して使う。
OverlayBox とは開いた順に重なり、後から開いたものが前面に出る。クリックすると最前面に出る。
-->
<template>
  <Transition
    name="dwui-floating-component-fade"
    @after-leave="emit('emit:close')"
  >
    <MovableWindow
      v-if="props.open"
      ref="refWindow"
      class="dwui-floating-component"
      :class="{ 'dwui-lock-scroll': props.lockScroll }"
      name="dwui-floating-component"
      :style="{ '--dwui-order-window': order }"
      :drag-mode="props.dragMode"
      :loading="props.loading"
      :close-label="resolveLibraryText('dwui.floating-component.close', props.closeLabel)"
      :clamp-bottom="false"
      :header-class="props.headerClass"
      :header-style="props.headerStyle"
      @pointerdown.capture="onPointerDownWindow"
      @dblclick="onDblClickWindow"
      @emit:close="emit('update:open', false)"
    >
      <template #title>
        {{ resolveLabel(props.title) }}
      </template>
      <template
        v-if="props.copyValue != null"
        #actions
      >
        <CopyButton
          class="dwui-floating-component-copy-button"
          :value="props.copyValue"
          :aria-label="resolveLibraryText('dwui.floating-component.copy', props.copyLabel)"
          :copied-message="props.showCopiedMessage ? () => resolveLibraryText('dwui.floating-component.copied', props.copiedMessage) : undefined"
        />
      </template>
      <slot />
    </MovableWindow>
  </Transition>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { ClassValue, StyleValue } from 'vue';
import CopyButton from '@/copy-button.vue';
import { useLabelResolver } from '@/helpers/label';
import { computeAnchoredPosition } from '@/internal/anchored-position';
import MovableWindow from '@/internal/movable-window.vue';
import { bringWindowToFront, releaseWindowOrder } from '@/internal/window-control';
import type { LabelText } from '@/helpers/label';
import type { MovableWindowDragMode } from '@/internal/window-control';

interface Props {
  /** 表示するか */
  open: boolean;
  /** 見出し */
  title?: LabelText;
  /** この要素の下に開く。下に収まらなければ上に開く。未指定ならページの表示中の左上に開く */
  anchor?: HTMLElement;
  /** 画面の中央に開く。anchor より優先する */
  center?: boolean;
  /** ドラッグで移動するときに掴む範囲。未指定なら移動できない */
  dragMode?: MovableWindowDragMode;
  /** ウィンドウに暗幕とスピナーを重ね、中身を操作できなくする */
  loading: boolean;
  /** 閉じるボタンの読み上げ名 */
  closeLabel?: LabelText;
  /** 見出しにコピーボタンを置き、この値をコピーする */
  copyValue?: string | number | (() => string | number);
  /** コピーボタンの読み上げ名 */
  copyLabel?: LabelText;
  /** コピーした後に snackbar で知らせる */
  showCopiedMessage?: boolean;
  /** コピーした後に snackbar で知らせる文言 */
  copiedMessage?: LabelText;
  /** ウィンドウのダブルクリックで閉じる */
  closeOnDblClick?: boolean;
  /** 開いている間、背面のページをスクロールさせない */
  lockScroll?: boolean;
  /** 初期の幅・高さ(px)。未指定なら中身に合わせる */
  initialSize?: {
    width?: number;
    height?: number;
  };
  /** 見出しに付けるクラス */
  headerClass?: ClassValue;
  /** 見出しに付けるスタイル */
  headerStyle?: StyleValue;
}
const props = withDefaults(defineProps<Props>(), {
  title: undefined,
  anchor: undefined,
  center: false,
  dragMode: undefined,
  closeLabel: undefined,
  copyValue: undefined,
  copyLabel: undefined,
  showCopiedMessage: true,
  copiedMessage: undefined,
  closeOnDblClick: false,
  lockScroll: false,
  initialSize: undefined,
  headerClass: undefined,
  headerStyle: undefined
});

interface Emits {
  /** 閉じる操作がされた */
  (e: 'update:open', value: boolean): void;
  /** 閉じるアニメーションが終わり、ウィンドウが取り除かれた */
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

const { resolveLabel, resolveLibraryText } = useLabelResolver();

const refWindow = ref<InstanceType<typeof MovableWindow>>();
const order = ref(0);
bringWindowToFront(order);

const onPointerDownWindow = (): void => {
  bringWindowToFront(order);
};

const onDblClickWindow = (): void => {
  if (props.closeOnDblClick) {
    emit('update:open', false);
  }
};

/**
 * 初期の寸法と位置を決める。寸法は画面に収まるよう 90% までに抑える
 */
const place = (): void => {
  const movable = refWindow.value;
  if (!movable?.element) {
    return;
  }
  const rect = movable.element.getBoundingClientRect();
  let width = props.initialSize?.width ?? rect.width;
  if (window.innerWidth < width) {
    width = window.innerWidth * 0.9;
  }
  let height = props.initialSize?.height ?? -1;
  if (window.innerHeight < height) {
    height = window.innerHeight * 0.9;
  }
  movable.size.width = width;
  // 高さは指定があるときだけ固定する。未指定なら、幅が確定した後のレイアウトで中身に合わせた高さになる
  movable.size.height = height;

  const scrollLeft = document.documentElement.scrollLeft;
  const scrollTop = document.documentElement.scrollTop;
  // 寸法の指定はまだ描画に反映されていないため、指定があればその値で位置を決める
  const panel = {
    width,
    height: 0 <= height ? height : rect.height
  };
  const viewport = {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight
  };
  if (props.center) {
    movable.position.x = Math.max(0, (viewport.width - panel.width) / 2) + scrollLeft;
    movable.position.y = Math.max(0, (viewport.height - panel.height) / 2) + scrollTop;
  } else if (props.anchor) {
    const anchor = props.anchor.getBoundingClientRect();
    const position = computeAnchoredPosition(anchor, panel, viewport, {
      placement: 'bottom-start',
      offset: 0,
      margin: 0,
      arrowMargin: 0
    });
    // アンカーの上にも下にも収まらないときは縦の中央に、左右のどちらの端をそろえても収まらないときは横の中央に置く
    const noRoomVertically = anchor.top < panel.height && viewport.height - (anchor.top + anchor.height) < panel.height;
    const noRoomHorizontally = viewport.width - anchor.left < panel.width && anchor.left + anchor.width < panel.width;
    const top = noRoomVertically ? Math.max(0, (viewport.height - panel.height) / 2) : position.top;
    const left = noRoomHorizontally ? Math.max(0, (viewport.width - panel.width) / 2) : position.left;
    movable.position.x = left + scrollLeft;
    movable.position.y = top + scrollTop;
  } else {
    movable.position.x = 10 + scrollLeft;
    movable.position.y = 10 + scrollTop;
  }
};

onMounted(() => {
  if (props.open) {
    place();
  }
});

onBeforeUnmount(() => {
  releaseWindowOrder(order);
});
</script>

<style>
:where(html:has(.dwui-floating-component.dwui-lock-scroll), html:has(.dwui-floating-component.dwui-lock-scroll) > body) {
  overflow: hidden;
}

:where(.dwui-floating-component) {
  z-index: calc(var(--dwui-z-index-floating-component, 5000) + var(--dwui-order-window, 0));
  --dwui-min-width-movable-window: var(--dwui-min-width-floating-component, 200px);
  --dwui-max-height-movable-window: var(--dwui-max-height-floating-component, 90vh);
  --dwui-border-color-movable-window: var(--dwui-border-color-floating-component, light-dark(#8f8f8f, #6b6f76));
  --dwui-radius-movable-window: var(--dwui-radius-floating-component, 4px);
  --dwui-background-movable-window: var(--dwui-background-floating-component, Canvas);
  --dwui-color-text-movable-window: var(--dwui-color-text-floating-component, CanvasText);
  --dwui-box-shadow-movable-window: var(--dwui-box-shadow-floating-component, 0 2px 8px rgba(0, 0, 0, 0.33));
  --dwui-padding-movable-window-header: var(--dwui-padding-floating-component-header, 0.17em 0.33em);
  --dwui-background-movable-window-header: var(--dwui-background-floating-component-header, transparent);
  --dwui-color-text-movable-window-header: var(--dwui-color-text-floating-component-header, inherit);
  --dwui-background-movable-window-close-button-hover: var(--dwui-background-floating-component-close-button-hover, light-dark(rgba(0, 0, 0, 0.08), rgba(255, 255, 255, 0.12)));
  --dwui-padding-movable-window-body: var(--dwui-padding-floating-component-body, 0.4em);
  --dwui-color-text-movable-window-resizer: var(--dwui-color-text-floating-component-resizer, GrayText);
  --dwui-background-movable-window-loading: var(--dwui-background-floating-component-loading, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
  --dwui-size-movable-window-spinner: var(--dwui-size-floating-component-spinner, 100px);
  --dwui-border-color-movable-window-spinner: var(--dwui-border-color-floating-component-spinner, light-dark(rgba(0, 0, 0, 0.15), rgba(255, 255, 255, 0.2)));
  --dwui-border-color-movable-window-spinner-accent: var(--dwui-border-color-floating-component-spinner-accent, light-dark(rgba(47, 90, 74, 0.8), rgba(140, 200, 170, 0.8)));
}

/* 長い行のメッセージでも、ウィンドウが画面からはみ出さないようにする */
:where(.dwui-floating-message) {
  max-width: var(--dwui-max-width-floating-message, 95vw);
}

:where(.dwui-floating-component-message) {
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

:where(.dwui-floating-component-fade-enter-active, .dwui-floating-component-fade-leave-active) {
  transition: opacity 0.25s ease;
}

:where(.dwui-floating-component-fade-enter-from, .dwui-floating-component-fade-leave-to) {
  opacity: 0;
}
</style>
