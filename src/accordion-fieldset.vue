<!--
中身を開閉できるfieldset
-->
<template>
  <fieldset
    class="dwui-accordion-fieldset"
    :disabled="props.disabled"
  >
    <legend class="dwui-accordion-legend">
      <button
        type="button"
        class="dwui-accordion-toggle"
        :aria-expanded="expanded"
        @click="onClickToggle"
      >
        <SvgTriangleButton :direction="expanded ? 'up' : 'down'" />
        <LabelIcon v-if="props.legend != null || slots.legend != null || slots.icon != null">
          <!-- 渡されたスロットだけを中継する。空のラベルを渡すとアイコンの後ろに間隔が空くため -->
          <template
            v-if="slots.icon != null"
            #icon
          >
            <slot name="icon" />
          </template>
          <template
            v-if="props.legend != null || slots.legend != null"
            #default
          >
            <slot name="legend">{{ resolveLabel(props.legend) }}</slot>
          </template>
        </LabelIcon>
      </button>
    </legend>
    <div
      ref="refContents"
      :class="[ 'dwui-accordion-contents', shrinkable ? expanded ? 'dwui-expanded' : 'dwui-shrunk' : '' ]"
    >
      <slot />
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { SvgTriangleButton } from '@digitalwalletcorp/vue-svg-icons';
import LabelIcon from '@/label-icon.vue';
import { resolveLabel } from '@/helpers/label';
import { useShrinkable } from '@/internal/use-shrinkable';
import type { LabelText } from '@/helpers/label';

export interface Props {
  /** 凡例の文字。HTMLを含める場合は#legendスロットを使う */
  legend?: LabelText;
  /** trueの場合、fieldsetを無効にする */
  disabled?: boolean;
  /** trueの場合、開いた状態で表示する デフォルト false。v-model:expanded で束縛しないときの初期値 */
  initialExpand?: boolean;
}
const props = defineProps<Props>();

export interface Slots {
  /** 凡例の文字の前に表示するアイコン */
  icon?(): unknown;
  /** 凡例。legendより優先する */
  legend?(): unknown;
  default?(): unknown;
}
const slots = defineSlots<Slots>();

const refContents = ref<HTMLElement>();
// 真偽値の prop は未指定だと false に変換されるため、未指定を undefined のまま受けるよう既定値を明示する
/** 親が v-model:expanded で束縛したときの開閉状態。束縛しなければ undefined */
const model = defineModel<boolean | undefined>('expanded', { default: undefined });
/** 束縛しないときの開閉状態 */
const localExpanded = ref(!!props.initialExpand);
const expanded = computed({
  get: (): boolean => model.value ?? localExpanded.value,
  set: (value: boolean): void => {
    localExpanded.value = value;
    model.value = value;
  }
});
const shrinkable = useShrinkable(refContents);

const onClickToggle = () => {
  expanded.value = !expanded.value;
};
</script>

<style>
:where(.dwui-accordion-fieldset) {
  position: relative;
}

/* 開閉ボタンは押しボタンではなく凡例と一体の操作として見せるため、既定では枠・背景を持たない */
:where(.dwui-accordion-toggle) {
  display: inline-flex;
  align-items: center;
  gap: 0.33em;
  margin-left: 0.33em;
  padding: 0;
  border: none;
  background: none;
  color: inherit;
  cursor: pointer;
}

:where(.dwui-accordion-toggle:disabled) {
  opacity: 0.6;
  cursor: not-allowed;
}

:where(.dwui-accordion-toggle:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-accordion-contents) {
  position: relative;
  width: fit-content;
  padding: 0.17em;
  overflow: hidden;
  opacity: 1;
}

:where(.dwui-accordion-contents.dwui-expanded) {
  transition: all 0.3s linear;
}

:where(.dwui-accordion-contents.dwui-shrunk) {
  height: auto;
  max-height: 70px;
  opacity: 0.75;
  transition: all 0.3s linear;
}
</style>
