<!--
画面全体を覆うローディング。
loading が true の間は <dialog> をモーダルで開き、暗幕とスピナーを表示して画面の操作を受け付けなくする。
Esc キーでは閉じない。
-->
<template>
  <dialog
    ref="refDialog"
    class="dwui-screen-loading"
    closedby="none"
    @cancel.prevent
  >
    <div class="dwui-screen-loading-spinner" />
  </dialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

export interface Props {
  /** 読み込み中か */
  loading: boolean;
}
const props = defineProps<Props>();

const refDialog = ref<HTMLDialogElement | null>(null);

const open = () => {
  const dialog = refDialog.value;
  if (dialog && !dialog.open) {
    dialog.showModal();
  }
};

const close = () => {
  const dialog = refDialog.value;
  if (dialog?.open) {
    dialog.close();
  }
};

onMounted(() => {
  if (props.loading) {
    open();
  }
});

onBeforeUnmount(() => {
  close();
});

watch(() => props.loading, (newValue) => {
  if (newValue) {
    open();
  } else {
    close();
  }
}, { flush: 'post' });
</script>

<style>
:where(.dwui-screen-loading) {
  padding: 0;
  border: none;
  outline: none;
  background-color: transparent;
  background-image: none;
  overflow: visible;
}

/*
 * showModal() でフォーカスを受けるのはこの dialog 自身なので、アプリ側の :focus-visible のリングが出てしまう。
 * 操作を受け付けない暗幕なので、:where() にせずアプリ側の指定より強くして打ち消す
 */
.dwui-screen-loading:focus-visible {
  outline: none;
}

:where(.dwui-screen-loading)::backdrop {
  background: var(--dwui-background-screen-loading, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
}

:where(.dwui-screen-loading-spinner) {
  box-sizing: border-box;
  width: var(--dwui-size-screen-loading-spinner, 100px);
  height: var(--dwui-size-screen-loading-spinner, 100px);
  border: var(--dwui-border-width-screen-loading-spinner, 6px) solid var(--dwui-border-color-screen-loading-spinner, light-dark(rgba(0, 0, 0, 0.15), rgba(255, 255, 255, 0.2)));
  border-left-color: var(--dwui-border-color-screen-loading-spinner-accent, light-dark(rgba(47, 90, 74, 0.8), rgba(140, 200, 170, 0.8)));
  border-radius: 50%;
  animation: dwui-screen-loading-spin 1.1s linear infinite;
}

@keyframes dwui-screen-loading-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
