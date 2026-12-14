<!--
メッセージの1行。行頭に名前で選んだアイコンを置き、文言を並べる
ModalDialog と showFloatingMessage が、IconMessage を渡された行の描画に使う
-->
<template>
  <LabelIcon :icon-align="props.message.iconAlign">
    <template
      v-if="icon"
      #icon
    >
      <component
        :is="icon.component"
        v-bind="icon.props"
      />
    </template>
    <span
      v-if="props.html"
      v-html="props.message.label"
    />
    <template v-else>
      {{ props.message.label }}
    </template>
  </LabelIcon>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { Component } from 'vue';
import LabelIcon from '@/label-icon.vue';
import { resolvePresetIcon } from '@/internal/preset-icon';
import type { ResolvedIconMessage } from '@/internal/message';

interface Props {
  /** 文言を文字列に解決した行 */
  message: ResolvedIconMessage;
  /** 文言を HTML として表示する */
  html?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  html: false
});

/** メッセージの行頭に置くため、大きさの既定は文字に合う small にする。名前で選べないアイコンなら文言だけを表示する */
const icon = computed((): { component: Component; props: Record<string, unknown> } | undefined => {
  if (props.message.icon == null) {
    return undefined;
  }
  return resolvePresetIcon(props.message.icon, props.message.iconVariant ?? 'small', props.message.iconColor);
});
</script>
