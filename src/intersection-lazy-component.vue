<!--
スクロールに応じて、当該領域が画面表示領域になったときにコンテンツを描画するコンポーネント
一度描画したら、表示領域から外れても描画したままにする。
IntersectionObserver はブラウザにしか無いので、マウント後に生成する。
root にテンプレート参照を渡すと、このコンポーネントのマウント時にはまだ要素が入っていないため、オプションが変わったら監視をやり直す。
-->
<template>
  <div
    ref="refTarget"
    class="dwui-intersection-lazy-component"
  >
    <slot v-if="visible" />
    <slot
      v-else
      name="placeholder"
    />
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

export interface Props {
  /** 交差を判定するスクロール領域の要素。未指定ならビューポート */
  root?: Element | null;
  /** 判定する領域を root の端から広げる、または狭める量。CSS の margin と同じ書式 */
  rootMargin?: string;
  /** 中身を描画する交差の割合(0〜1)。配列も渡せる */
  threshold?: number | number[];
}
const props = defineProps<Props>();

export interface Emits {
  /** 初めて画面に入って中身を描画したときに発行する */
  (e: 'emit:visible'): void;
}
const emit = defineEmits<Emits>();

export interface Slots {
  /** 画面に入ってから描画する中身 */
  default?(): unknown;
  /** 画面に入るまでの間に表示する中身 */
  placeholder?(): unknown;
}
defineSlots<Slots>();

const refTarget = ref<HTMLElement>();
const visible = ref(false);

let observer: IntersectionObserver | undefined;

const observe = (): void => {
  observer?.disconnect();
  observer = undefined;
  if (!refTarget.value || visible.value) {
    return;
  }
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      visible.value = true;
      observer?.disconnect();
      observer = undefined;
      emit('emit:visible');
    }
  }, {
    root: props.root,
    rootMargin: props.rootMargin,
    threshold: props.threshold
  });
  observer.observe(refTarget.value);
};

onMounted(() => {
  observe();
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

watch(() => [props.root, props.rootMargin, props.threshold], () => {
  observe();
}, { flush: 'post' });
</script>
