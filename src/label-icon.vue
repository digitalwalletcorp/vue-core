<!--
アイコンとラベルを横に並べる
-->
<template>
  <span
    class="dwui-label-icon"
    :class="`dwui-label-icon-${props.iconAlign}`"
    :style="props.gap == null ? undefined : { '--dwui-gap-label-icon': props.gap }"
  >
    <span
      v-if="slots.icon != null || props.preset != null"
      class="dwui-icon"
    >
      <slot name="icon">
        <component
          :is="props.preset.icon"
          v-if="props.preset != null"
          v-bind="props.preset.iconProps"
          :class="props.iconClass"
          :style="props.iconStyle"
        />
      </slot>
    </span>
    <!-- スロットに複数の要素が入ってもラベルとして1つにまとめ、アイコンとの間隔をラベル側で空ける -->
    <span
      v-if="slots.default != null || props.preset != null"
      class="dwui-label"
      :class="props.labelClass"
      :style="props.labelStyle"
    >
      <slot>{{ typeof props.preset?.label === 'function' ? props.preset.label() : props.preset?.label }}</slot>
    </span>
  </span>
</template>

<script setup lang="ts">
import type { ClassValue, Component, StyleValue } from 'vue';
import type { LabelText } from '@/helpers/label';

/**
 * アイコンとラベルの組み合わせ
 */
export interface LabelPreset {
  /** アイコンのコンポーネント */
  icon: Component;
  /** アイコンに渡すProps */
  iconProps?: Record<string, unknown>;
  /** ラベル。言語切替に追従させる場合は、描画のたびに呼ばれる関数で渡す */
  label: LabelText;
}

export interface Props {
  /** アイコンとラベルの組み合わせ */
  preset?: LabelPreset;
  /** アイコンとラベルの間隔。未指定なら既定値(0.25em) */
  gap?: string;
  /** presetのアイコンに付けるclass。スロットで渡したアイコンには、スロット側で直接指定する */
  iconClass?: ClassValue;
  /** presetのアイコンに付けるstyle。スロットで渡したアイコンには、スロット側で直接指定する */
  iconStyle?: StyleValue;
  /** ラベルに付けるclass */
  labelClass?: ClassValue;
  /** ラベルに付けるstyle */
  labelStyle?: StyleValue;
  /** ラベルが複数行になったときのアイコンの縦位置。top: 1行目、middle: 全体の中央、bottom: 最終行 デフォルト 'middle' */
  iconAlign?: 'top' | 'middle' | 'bottom';
}
const props = withDefaults(defineProps<Props>(), {
  iconAlign: 'middle'
});

export interface Slots {
  icon?(): unknown;
  default?(): unknown;
}
const slots = defineSlots<Slots>();
</script>

<style>
/* ラベルが折り返しても、アイコンの横の幅に収まるようにflexで並べる */
:where(.dwui-label-icon) {
  display: inline-flex;
}

:where(.dwui-label-icon-top) {
  align-items: first baseline;
}

:where(.dwui-label-icon-middle) {
  align-items: center;
}

:where(.dwui-label-icon-bottom) {
  align-items: last baseline;
}

/*
 * flexアイテムになったアイコンにはvertical-alignが効かず、vue-svg-iconsがアイコンを文字の縦位置中央に揃える調整が無効になる。
 * そのため、アイコンを要素で包み、アイコンの縦位置はその要素の行の中でvertical-alignにより決める。
 * 包む要素は行のベースラインを持つので、top/bottomではそのベースラインをラベルの1行目・最終行に揃える
 */
:where(.dwui-label-icon > .dwui-icon) {
  flex: none;
}

/* 長いラベルがアイコンの横の幅を超えて伸びず、折り返しや省略表示ができるようにする */
:where(.dwui-label-icon > .dwui-label) {
  min-width: 0;
}

/* アイコンとラベルの間隔 */
:where(.dwui-label-icon > .dwui-label:not(:first-child)) {
  margin-left: var(--dwui-gap-label-icon, 0.25em);
}
</style>
