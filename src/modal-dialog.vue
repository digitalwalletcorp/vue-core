<!--
モーダルダイアログ
ブラウザ標準の <dialog> を showModal() で開き、メッセージと OK、または Yes / No のボタンを表示する。
ボタンか Esc で閉じ、閉じたボタンを close イベントで知らせる。
-->
<template>
  <dialog
    ref="refDialog"
    class="dwui-modal-dialog"
    :class="`dwui-modal-dialog-${props.type}`"
    :aria-labelledby="title ? titleId : undefined"
    :aria-describedby="bodyId"
    @cancel="onCancelDialog"
    @keydown="onKeydownDialog"
  >
    <div class="dwui-modal-dialog-header">
      <span class="dwui-modal-dialog-icon">
        <slot name="icon">
          <component :is="icons[props.type]" />
        </slot>
      </span>
      <template v-if="title">
        <span
          v-if="props.html"
          :id="titleId"
          class="dwui-modal-dialog-title"
          v-html="title"
        />
        <span
          v-else
          :id="titleId"
          class="dwui-modal-dialog-title"
        >
          {{ title }}
        </span>
      </template>
    </div>
    <div
      :id="bodyId"
      class="dwui-modal-dialog-body"
    >
      <slot>
        <template
          v-for="(item, index) in messages"
          :key="index"
        >
          <p v-if="isResolvedIconMessage(item)">
            <IconMessage
              :message="item"
              :html="props.html"
            />
          </p>
          <pre v-else-if="typeof item !== 'string'">{{ toMessageText(item) }}</pre>
          <p
            v-else-if="props.html"
            v-html="item"
          />
          <p v-else>{{ item }}</p>
        </template>
        <div
          v-if="images.length"
          class="dwui-modal-dialog-images"
        >
          <img
            v-for="(item, index) in images"
            :key="index"
            :src="item.src"
            :alt="item.alt ?? ''"
            :title="item.title"
          >
        </div>
      </slot>
    </div>
    <div
      ref="refButtons"
      class="dwui-modal-dialog-buttons"
    >
      <button
        v-for="button in buttons"
        :key="button"
        type="button"
        class="dwui-modal-dialog-button"
        :class="`dwui-modal-dialog-button-${button}`"
        @click="onClickButton(button)"
      >
        {{ labels[button] }}
      </button>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, useId, watch } from 'vue';
import { SvgCritical, SvgInfo, SvgQuestion, SvgWarningSign } from '@digitalwalletcorp/vue-svg-icons';
import { useLabelResolver } from '@/helpers/label';
import IconMessage from '@/internal/icon-message.vue';
import { isResolvedIconMessage, toMessageContent, toMessageText } from '@/internal/message';
import type { ResolvedIconMessage } from '@/internal/message';
import type { LabelText } from '@/helpers/label';
import type { ModalDialogButton, ModalDialogImage, ModalDialogMessage, ModalDialogResult, ModalDialogType } from '@/helpers/modal-dialog';

export interface Props {
  /** ダイアログの種類 */
  type?: ModalDialogType;
  /** 見出し */
  title?: LabelText;
  /** 表示するメッセージ。配列なら1要素を1段落として表示する。IconMessage は行頭にアイコンを置いて表示し、LabelCode と IconMessage 以外のオブジェクトは整形した JSON 風のテキストで表示する */
  message?: ModalDialogMessage | ModalDialogMessage[];
  /** true の場合、見出しと文字列のメッセージ、IconMessage の文言を HTML として表示する */
  html?: boolean;
  /** メッセージの下に並べる画像 */
  image?: ModalDialogImage | ModalDialogImage[];
  /** 左から順に並べるボタン。未指定なら confirm は Yes と No、それ以外は OK */
  buttons?: ModalDialogButton[];
  /** OK ボタンの文字 */
  okLabel?: LabelText;
  /** Yes ボタンの文字 */
  yesLabel?: LabelText;
  /** No ボタンの文字 */
  noLabel?: LabelText;
  /** Cancel ボタンの文字 */
  cancelLabel?: LabelText;
}
const props = withDefaults(defineProps<Props>(), {
  type: 'info',
  title: undefined,
  message: undefined,
  html: false,
  image: undefined,
  buttons: undefined,
  okLabel: undefined,
  yesLabel: undefined,
  noLabel: undefined,
  cancelLabel: undefined
});

export interface Emits {
  /** ボタンか Esc でダイアログが閉じた */
  (e: 'emit:close', result: ModalDialogResult): void;
}
const emit = defineEmits<Emits>();

export interface Slots {
  /** 見出しの左に出すアイコン */
  icon?(): unknown;
  /** メッセージと画像に代えて表示する中身 */
  default?(): unknown;
}
defineSlots<Slots>();

/** 表示するか。ボタンか Esc で閉じると false になる */
const open = defineModel<boolean>('open', { default: false });

const { resolveLabel, resolveLibraryText } = useLabelResolver();

const refDialog = ref<HTMLDialogElement>();
const refButtons = ref<HTMLElement>();

const titleId = useId();
const bodyId = useId();
const icons = {
  info: SvgInfo,
  confirm: SvgQuestion,
  warn: SvgWarningSign,
  error: SvgCritical
};
/** 開いたときにフォーカスするボタンの優先順。操作を取り消す側のボタンを優先する */
const focusOrder: ModalDialogButton[] = ['cancel', 'no', 'yes', 'ok'];

const buttons = computed((): ModalDialogButton[] => props.buttons ?? (props.type === 'confirm' ? ['yes', 'no'] : ['ok']));

const title = computed((): string | undefined => props.title == null ? undefined : resolveLabel(props.title));

const labels = computed((): Record<ModalDialogButton, string> => ({
  ok: resolveLibraryText('dwui.modal-dialog.ok', props.okLabel),
  yes: resolveLibraryText('dwui.modal-dialog.yes', props.yesLabel),
  no: resolveLibraryText('dwui.modal-dialog.no', props.noLabel),
  cancel: resolveLibraryText('dwui.modal-dialog.cancel', props.cancelLabel)
}));

const messages = computed((): (string | ResolvedIconMessage | object)[] => {
  return [props.message ?? []].flat().map((item) => toMessageContent(item, resolveLabel));
});

const images = computed((): Exclude<ModalDialogImage, string>[] => [props.image ?? []].flat().map((image) => {
  if (typeof image === 'string') {
    return { src: image };
  }
  return image;
}));

const onClickButton = (result: ModalDialogResult): void => {
  closeDialog(result);
};

const onCancelDialog = (event: Event): void => {
  event.preventDefault();
  closeDialog('cancel');
};

const onKeydownDialog = (event: KeyboardEvent): void => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
    return;
  }
  const elements = [...refButtons.value?.children ?? []] as HTMLElement[];
  const index = elements.indexOf(document.activeElement as HTMLElement);
  if (index < 0) {
    return;
  }
  elements[event.key === 'ArrowRight' ? index + 1 : index - 1]?.focus();
};

const showDialog = (): void => {
  refDialog.value?.showModal();
  const focused = focusOrder.find((button) => buttons.value.includes(button));
  const index = focused ? buttons.value.indexOf(focused) : -1;
  (refButtons.value?.children[index] as HTMLElement | undefined)?.focus();
};

const closeDialog = (result: ModalDialogResult): void => {
  // close を受けてすぐにアンマウントされても、ダイアログが閉じてフォーカスが戻るよう先に閉じる
  refDialog.value?.close();
  open.value = false;
  emit('emit:close', result);
};

onMounted(() => {
  if (open.value) {
    showDialog();
  }
});

watch(open, (newValue) => {
  if (newValue) {
    showDialog();
  } else {
    refDialog.value?.close();
  }
}, { flush: 'post' });
</script>

<style>
:where(.dwui-modal-dialog) {
  box-sizing: border-box;
  width: var(--dwui-width-modal-dialog, 50vw);
  min-width: min(320px, 100%);
  padding: var(--dwui-padding-modal-dialog, 1.67em 2.5em);
  border: 1px solid var(--dwui-border-color-modal-dialog, light-dark(#8f8f8f, #6b6f76));
  border-radius: var(--dwui-radius-modal-dialog, 4px);
  background: var(--dwui-background-modal-dialog, Canvas);
  color: var(--dwui-color-text-modal-dialog, CanvasText);
  box-shadow: var(--dwui-box-shadow-modal-dialog, 0 2px 8px rgba(0, 0, 0, 0.33));
}

:where(.dwui-modal-dialog)::backdrop {
  background: var(--dwui-background-modal-dialog-backdrop, rgba(0, 0, 0, 0.5));
}

:where(.dwui-modal-dialog-header) {
  display: flex;
  align-items: center;
  gap: 0.33em;
}

:where(.dwui-modal-dialog-icon) {
  display: flex;
  flex: none;
  font-size: var(--dwui-font-size-modal-dialog-icon, 1.83em);
}

:where(.dwui-modal-dialog-body) {
  padding: 0.83em;
  overflow-wrap: anywhere;
}

:where(.dwui-modal-dialog-body p),
:where(.dwui-modal-dialog-body pre) {
  margin: 0;
  white-space: pre-wrap;
}

:where(.dwui-modal-dialog-body pre) {
  font: inherit;
}

:where(.dwui-modal-dialog-images) {
  display: flex;
  flex-wrap: wrap;
  /* 高さの違う画像を並べたときに、低い画像が引き伸ばされないようにする */
  align-items: flex-start;
  gap: 0.33em;
  margin-top: 0.67em;
}

:where(.dwui-modal-dialog-images img) {
  width: var(--dwui-width-modal-dialog-image, 200px);
  max-width: 100%;
  height: auto;
}

:where(.dwui-modal-dialog-buttons) {
  display: flex;
  justify-content: space-evenly;
  padding: 0.83em;
}

/* ボタンの既定の見た目は LabelButton と同じ構成にし、色はアプリが変数で差し替える */
:where(.dwui-modal-dialog-button) {
  min-width: var(--dwui-min-width-modal-dialog-button, 80px);
  padding: 0.25em 0.83em;
  border: 1px solid var(--dwui-border-color-modal-dialog-button, light-dark(#8f8f8f, #6b6f76));
  border-radius: 3px;
  background: var(--dwui-background-modal-dialog-button, light-dark(#f4f4f4, #3a3c40));
  color: var(--dwui-color-text-modal-dialog-button, light-dark(#1a1a1a, #e6e6e6));
  font: inherit;
  cursor: pointer;
}

:where(.dwui-modal-dialog-button:not(:disabled):hover) {
  background: var(--dwui-background-modal-dialog-button-hover, light-dark(#e6e6e6, #474a50));
}

:where(.dwui-modal-dialog-button:not(:disabled):active) {
  background: var(--dwui-background-modal-dialog-button-active, light-dark(#d6d6d6, #2f3135));
}

:where(.dwui-modal-dialog-button:disabled) {
  opacity: 0.6;
  cursor: not-allowed;
}

:where(.dwui-modal-dialog-button:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
