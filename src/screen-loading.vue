<!--
画面全体を覆うローディング。
loading が true の間は <dialog> をモーダルで開き、暗幕とスピナーを表示して画面の操作を受け付けなくする。
Esc キーでは閉じない。
サーバが返した HTML の段階から open 属性で開いた状態にし、モーダルで開けるようになるまでの間も画面を覆う。ssr を false にすると、この段階では表示しない。
-->
<template>
  <dialog
    ref="refDialog"
    class="dwui-screen-loading"
    :open="initialOpen || undefined"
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
  /** false の場合、サーバが返した HTML の段階では表示しない デフォルト true */
  ssr?: boolean;
}
const props = withDefaults(defineProps<Props>(), {
  ssr: true
});

// 最初の描画でだけ使う値。その後の開閉は showModal / close で行うため、props の変化には追従させない
const initialOpen = props.ssr && props.loading;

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
  // open 属性で開いた状態はモーダルではないため、いったん閉じてからモーダルで開き直す
  close();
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

/* open 属性で開いていて、まだモーダルになっていない状態。::backdrop が無いため、dialog 自身で画面を覆う */
:where(.dwui-screen-loading[open]:not(:modal)) {
  position: fixed;
  inset: 0;
  z-index: var(--dwui-z-index-screen-loading, 9999);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  background: var(--dwui-background-screen-loading, light-dark(rgba(0, 0, 0, 0.25), rgba(0, 0, 0, 0.5)));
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
