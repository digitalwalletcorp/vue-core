<!--
基準要素の近くに出すパネル
popover 属性で最前面に描画するので、親の overflow や z-index の影響を受けない。
表示位置は開いた時点で寸法を測って決めるため、位置が決まるまでパネルは画面に表示しない。
開いている間はスクロール・リサイズのたびに基準要素の位置に合わせて置き直す。
-->
<template>
  <div
    ref="refPanel"
    class="dwui-anchored-popover"
    :class="{ 'dwui-arrow': props.arrow }"
    :popover="props.mode"
    :data-side="side"
    @toggle="onTogglePopover"
  >
    <div class="dwui-anchored-popover-content">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
import { computeAnchoredPosition } from '@/internal/anchored-position';
import type { PopoverPlacement, Side } from '@/internal/anchored-position';

interface Props {
  /** 基準要素 */
  anchor?: HTMLElement;
  /** 基準要素に対するパネルの表示位置。収まらないときは反対側に出す */
  placement: PopoverPlacement;
  /** 基準要素を指す矢印を付ける */
  arrow: boolean;
  /** popover 属性の値。auto は外側のクリックや Esc で閉じ、manual は利用側が閉じる */
  mode: 'auto' | 'manual';
}
const props = defineProps<Props>();

interface Emits {
  (e: 'emit:open'): void;
  (e: 'emit:close'): void;
}
const emit = defineEmits<Emits>();

const refPanel = ref<HTMLElement>();
const side = ref<Side>();

/** 基準要素とパネルの間隔(px) */
const gap = 4;
/** 矢印がパネルからはみ出す高さ(px)。CSS の矢印の寸法と合わせる */
const arrowHeight = 7;
/** 矢印の中心をパネルの端から離す距離(px)。角丸に矢印がかからないようにする */
const arrowMargin = 12;
/** ビューポートの端との最小の余白(px) */
const margin = 8;

const hide = (): void => {
  refPanel.value?.hidePopover();
};

const show = (): void => {
  refPanel.value?.showPopover();
};

const place = (): void => {
  const panel = refPanel.value;
  if (!props.anchor || !panel) {
    return;
  }
  const viewport = {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight
  };
  const position = computeAnchoredPosition(props.anchor.getBoundingClientRect(), panel.getBoundingClientRect(), viewport, {
    placement: props.placement,
    offset: props.arrow ? gap + arrowHeight : gap,
    margin,
    arrowMargin
  });
  side.value = position.side;
  panel.style.top = `${position.top}px`;
  panel.style.left = `${position.left}px`;
  panel.style.setProperty('--dwui-offset-arrow', `${position.arrow}px`);
  panel.style.visibility = 'visible';
};

// パネルの中のスクロールでは基準要素が動かないので置き直さない
const onScroll = (event: Event): void => {
  if (!refPanel.value?.contains(event.target as Node)) {
    place();
  }
};

const onTogglePopover = (event: ToggleEvent): void => {
  if (event.newState === 'open') {
    place();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', place);
    emit('emit:open');
  } else {
    if (refPanel.value) {
      refPanel.value.style.visibility = '';
    }
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', place);
    emit('emit:close');
  }
};

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll, true);
  window.removeEventListener('resize', place);
});

defineExpose({
  /** パネルの要素。invoker の設定や、要素がパネルの中かの判定に使う */
  element: refPanel,
  show,
  hide
});
</script>

<style>
/*
 * 色や余白は --dwui-*-anchored-popover で受け取る。利用側のコンポーネントがこの変数に自分の公開変数を割り当てる
 * 矢印の分だけ overflow を visible にし、中身のスクロールは内側の要素で行う
 */
:where(.dwui-anchored-popover) {
  inset: auto;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  max-width: var(--dwui-max-width-anchored-popover, calc(100vw - 16px));
  max-height: var(--dwui-max-height-anchored-popover, calc(100vh - 16px));
  margin: 0;
  padding: 0;
  border: 1px solid var(--dwui-border-color-anchored-popover, light-dark(#8f8f8f, #6b6f76));
  border-radius: var(--dwui-radius-anchored-popover, 4px);
  background: var(--dwui-background-anchored-popover, Canvas);
  color: var(--dwui-color-text-anchored-popover, CanvasText);
  box-shadow: var(--dwui-box-shadow-anchored-popover, 0 2px 8px rgba(0, 0, 0, 0.25));
  font: inherit;
  visibility: hidden;
  overflow: visible;
}

:where(.dwui-anchored-popover-content) {
  min-height: 0;
  padding: var(--dwui-padding-anchored-popover, 0.67em 1em);
  overflow: auto;
}

/* 矢印は 45 度回転した正方形の外側の 2 辺だけを見せる。--dwui-offset-arrow は開くたびに JS が設定する */
:where(.dwui-anchored-popover.dwui-arrow)::before {
  content: '';
  position: absolute;
  width: 10px;
  height: 10px;
  box-sizing: border-box;
  border: 1px solid var(--dwui-border-color-anchored-popover, light-dark(#8f8f8f, #6b6f76));
  background: var(--dwui-background-anchored-popover-arrow, var(--dwui-background-anchored-popover, Canvas));
  transform: rotate(45deg);
}

:where(.dwui-anchored-popover.dwui-arrow[data-side='bottom'])::before {
  top: -6px;
  left: calc(var(--dwui-offset-arrow) - 6px);
  border-right-color: transparent;
  border-bottom-color: transparent;
}

:where(.dwui-anchored-popover.dwui-arrow[data-side='top'])::before {
  bottom: -6px;
  left: calc(var(--dwui-offset-arrow) - 6px);
  border-top-color: transparent;
  border-left-color: transparent;
}

:where(.dwui-anchored-popover.dwui-arrow[data-side='right'])::before {
  top: calc(var(--dwui-offset-arrow) - 6px);
  left: -6px;
  border-top-color: transparent;
  border-right-color: transparent;
}

:where(.dwui-anchored-popover.dwui-arrow[data-side='left'])::before {
  top: calc(var(--dwui-offset-arrow) - 6px);
  right: -6px;
  border-bottom-color: transparent;
  border-left-color: transparent;
}
</style>
