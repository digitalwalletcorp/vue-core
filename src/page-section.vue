<!--
見出し付きの区画
-->
<template>
  <section class="dwui-page-section">
    <div
      v-if="props.title != null"
      class="dwui-page-section-title"
      :class="props.titleClass"
      :style="props.titleStyle"
    >
      <LabelIcon>
        <template #icon>
          <slot name="icon">
            <component
              :is="presetIcon.component"
              v-bind="presetIcon.props"
            />
          </slot>
        </template>
        {{ resolveLabel(props.title) }}
      </LabelIcon>
    </div>
    <div class="dwui-page-section-content">
      <slot />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { ClassValue, Component, StyleValue } from 'vue';
import LabelIcon from '@/label-icon.vue';
import { resolveLabel } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import { resolvePresetIcon } from '@/internal/preset-icon';
import type { PresetIcon, PresetIconVariant } from '@/internal/preset-icon';

export interface Props {
  /** 見出しの文字。未指定なら見出しを表示しない */
  title?: LabelText;
  /** 見出しのアイコン。これ以外のアイコンは#iconスロットで渡す デフォルト 'diamond' */
  icon?: PresetIcon;
  /** diamond・circle・squareの大きさ。未指定ならアイコンの既定値(large) */
  iconVariant?: PresetIconVariant;
  /** diamond・circle・squareの色。未指定ならdiamondは#1a44b6、circleは#e78b2f、squareは#d13a2b */
  iconColor?: string;
  /** 見出しに付けるclass */
  titleClass?: ClassValue;
  /** 見出しに付けるstyle */
  titleStyle?: StyleValue;
}
const props = withDefaults(defineProps<Props>(), {
  icon: 'diamond'
});

export interface Slots {
  /** 見出しの文字の前に表示するアイコン。iconより優先する */
  icon?(): unknown;
  default?(): unknown;
}
defineSlots<Slots>();

const presetIcon = computed((): { component: Component; props: Record<string, unknown> } => resolvePresetIcon(props.icon, props.iconVariant, props.iconColor));
</script>

<style>
:where(.dwui-page-section) {
  display: block;
  margin: 0.33em 0 0.67em;
  padding-top: 0.17em;
  font-size: var(--dwui-font-size-page-section, inherit);
  font-weight: 500;
}

:where(.dwui-page-section-title) {
  display: flex;
  align-items: center;
  font-size: var(--dwui-font-size-page-section-title, 1.17em);
}

:where(.dwui-page-section-content) {
  margin: 0.67em 0 0.67em 1.33em;
}
</style>
