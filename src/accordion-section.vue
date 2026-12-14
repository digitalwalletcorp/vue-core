<!--
中身を開閉できる領域。中身の下に開閉ボタンを置く
-->
<template>
  <div class="dwui-accordion-section">
    <div
      ref="refContents"
      class="dwui-accordion-section-contents"
      :class="[
        shrinkable ? expanded ? 'dwui-expanded' : 'dwui-shrunk' : '',
        { 'dwui-no-gradient': props.noGradient }
      ]"
    >
      <slot />
    </div>
    <div
      v-if="shrinkable"
      class="dwui-accordion-section-control"
    >
      <span
        role="button"
        class="dwui-accordion-section-toggle"
        :tabindex="props.disabled ? undefined : 0"
        :aria-disabled="props.disabled || undefined"
        :aria-expanded="expanded"
        @click.stop="onClickToggle"
        @keydown.enter.prevent="onClickToggle"
        @keydown.space.prevent="onClickToggle"
      >
        <LabelIcon v-if="toggleIcon() != null || toggleLabel != null">
          <template
            v-if="toggleIcon() != null"
            #icon
          >
            <component
              :is="toggleIcon()"
              v-bind="toggleIconProps()"
            />
          </template>
          <template
            v-if="toggleLabel != null"
            #default
          >
            {{ toggleLabel }}
          </template>
        </LabelIcon>
        <SvgTriangleButton
          v-else
          :direction="expanded ? 'up' : 'down'"
        />
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { Component, Slot } from 'vue';
import { SvgTriangleButton } from '@digitalwalletcorp/vue-svg-icons';
import LabelIcon from '@/label-icon.vue';
import { useLabelResolver } from '@/helpers/label';
import { useShrinkable } from '@/internal/use-shrinkable';
import type { LabelText } from '@/helpers/label';
import type { LabelPreset } from '@/label-icon.vue';

// 開閉ボタンのアイコンとラベルは別々に決める。どちらも、スロット/ラベルの指定 > プリセット の順で使う
// 何も指定が無い場合だけ、既定の三角を表示する
export interface Props {
  /** trueの場合、開閉ボタンを無効にする */
  disabled?: boolean;
  /** trueの場合、開いた状態で表示する デフォルト false。v-model:expanded で束縛しないときの初期値 */
  initialExpand?: boolean;
  /** trueの場合、縮めたときに中身の下側をぼかさない */
  noGradient?: boolean;
  /** 縮めているときの開閉ボタン(開く)のラベル */
  expandLabel?: LabelText;
  /** 開いているときの開閉ボタン(閉じる)のラベル */
  collapseLabel?: LabelText;
  /** 縮めているときの開閉ボタン(開く)のアイコンとラベル */
  expandPreset?: LabelPreset;
  /** 開いているときの開閉ボタン(閉じる)のアイコンとラベル */
  collapsePreset?: LabelPreset;
}
const props = defineProps<Props>();

export interface Slots {
  /** 縮めているときの開閉ボタン(開く)のアイコン */
  'expand-icon'?(): unknown;
  /** 開いているときの開閉ボタン(閉じる)のアイコン */
  'collapse-icon'?(): unknown;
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
const { resolveLabel } = useLabelResolver();

const togglePreset = computed((): LabelPreset | undefined => expanded.value ? props.collapsePreset : props.expandPreset);

/**
 * 開閉ボタンに表示するアイコン。スロットは関数のままコンポーネントとして描画する
 * スロットはリアクティブではないため、computedでキャッシュせず描画のたびに取り出す
 *
 * @returns {Slot | Component | undefined}
 */
const toggleIcon = (): Slot | Component | undefined => {
  const slot = expanded.value ? slots['collapse-icon'] : slots['expand-icon'];
  return (slot as Slot | undefined) ?? togglePreset.value?.icon;
};

/**
 * プリセットのアイコンに渡すProps。スロットで渡したアイコンには渡さない
 *
 * @returns {Record<string, unknown> | undefined}
 */
const toggleIconProps = (): Record<string, unknown> | undefined => {
  const slot = expanded.value ? slots['collapse-icon'] : slots['expand-icon'];
  return slot == null ? togglePreset.value?.iconProps : undefined;
};

const toggleLabel = computed((): string | undefined => {
  const label = (expanded.value ? props.collapseLabel : props.expandLabel) ?? togglePreset.value?.label;
  return label == null ? undefined : resolveLabel(label);
});

const onClickToggle = () => {
  if (props.disabled) {
    return;
  }
  expanded.value = !expanded.value;
};
</script>

<style>
:where(.dwui-accordion-section) {
  position: relative;
}

:where(.dwui-accordion-section-contents) {
  position: relative;
  width: fit-content;
  overflow: hidden;
}

:where(.dwui-accordion-section-contents.dwui-expanded) {
  transition: all 0.3s linear;
}

:where(.dwui-accordion-section-contents.dwui-shrunk) {
  height: auto;
  max-height: 70px;
  transition: all 0.3s linear;
}

/* 縮めたときは中身の下側を背景色へ溶け込ませ、続きがあることを示す */
:where(.dwui-accordion-section-contents.dwui-shrunk:not(.dwui-no-gradient))::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(180deg, transparent 0%, transparent 60%, var(--dwui-color-accordion-section-fade, Canvas) 100%);
  pointer-events: none;
}

:where(.dwui-accordion-section-control) {
  /* 中身(position: relative)より後に描き、縮めたときに重ねたボタンがぼかしの下に隠れないようにする */
  position: relative;
  display: flex;
  justify-content: center;
  width: 100%;
}

/* 縮めたときは中身に重なるため、開閉ボタンのラベルを読めるよう台座を持つ */
:where(.dwui-accordion-section-toggle) {
  display: inline-flex;
  align-items: center;
  padding: 0.17em 0.67em;
  border-radius: 0.33em;
  background: var(--dwui-background-accordion-section-toggle, rgba(128, 128, 128, 0.5));
  cursor: pointer;
  user-select: none;
}

:where(.dwui-accordion-section-toggle[aria-disabled='true']) {
  opacity: 0.6;
  cursor: not-allowed;
}

:where(.dwui-accordion-section-toggle:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}

:where(.dwui-accordion-section-toggle[aria-expanded='true']) {
  margin-top: 0.67em;
}

/* 縮めたときはボタンを中身のぼかしに少し重ね、中身とボタンの間を詰める */
:where(.dwui-accordion-section-toggle[aria-expanded='false']) {
  margin-top: -0.83em;
}
</style>
