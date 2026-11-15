<!--
ライトモードとダークモードを切り替えるスイッチ
選んだモードを <html> の class(light / dark)に反映し、localStorage に保存する。
保存値が無ければ OS の設定に従う。OS の設定が変わったとき、およびモードを切り替えたときは同一サイトのすべてのタブ、ウィンドウが追随する。
SSRではライトの状態で描画されるため、一瞬ちらつきが発生することがある。
これを回避するには dark-mode-selector.md に記載されている回避ロジックを実装する。
-->
<template>
  <button
    type="button"
    role="switch"
    class="dwui-dark-mode-selector"
    :aria-label="resolveLibraryText('dwui.dark-mode-selector.dark-mode', props.label)"
    :aria-checked="isDark"
    @click="onClickToggle"
  >
    <span class="dwui-dark-mode-selector-track">
      <span class="dwui-dark-mode-selector-icon-light"><slot name="icon-light"><SvgHighBrightness /></slot></span>
      <span class="dwui-dark-mode-selector-icon-dark"><slot name="icon-dark"><SvgMoonPhases :moon-age="3.85" /></slot></span>
    </span>
    <span class="dwui-dark-mode-selector-handle" />
  </button>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { SvgHighBrightness, SvgMoonPhases } from '@digitalwalletcorp/vue-svg-icons';
import { useLabelResolver } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';

type ColorScheme = 'light' | 'dark';

export interface Props {
  /** 選んだモードを保存する localStorage のキー */
  storageKey?: string;
  /** スイッチの読み上げ名 */
  label?: LabelText;
}
const props = withDefaults(defineProps<Props>(), {
  storageKey: 'dwui-color-scheme',
  label: undefined
});

export interface Emits {
  /** マウント時に決まったモードと、その後モードが変わるたびに、新しいモードを発行する */
  (e: 'emit:change', value: ColorScheme): void;
}
const emit = defineEmits<Emits>();

const { resolveLibraryText } = useLabelResolver();

export interface Slots {
  'icon-light'?(): unknown;
  'icon-dark'?(): unknown;
}
defineSlots<Slots>();

const isDark = ref<boolean>(false);

let applied: ColorScheme | null = null;
let mediaQuery: MediaQueryList | null = null;

const isColorScheme = (value: unknown): value is ColorScheme => value === 'light' || value === 'dark';

/** OS の設定から得られるモード */
const osScheme = (): ColorScheme => mediaQuery?.matches ? 'dark' : 'light';

/** 保存されているモード。無い場合や localStorage が使えない場合は null */
const storedScheme = (): ColorScheme | null => {
  try {
    const value = localStorage.getItem(props.storageKey);
    return isColorScheme(value) ? value : null;
  } catch {
    return null;
  }
};

/** モードを <html> の class に反映する。変わったときだけ change を発行する */
const applyScheme = (scheme: ColorScheme): void => {
  const classList = document.documentElement.classList;
  classList.remove(scheme === 'dark' ? 'light' : 'dark');
  classList.add(scheme);
  isDark.value = scheme === 'dark';
  if (applied !== scheme) {
    applied = scheme;
    emit('emit:change', scheme);
  }
};

/** モードを保存して反映する */
const selectScheme = (scheme: ColorScheme): void => {
  try {
    localStorage.setItem(props.storageKey, scheme);
  } catch {
    // 保存できなくても表示の切り替えは行う
  }
  applyScheme(scheme);
};

const onClickToggle = (): void => {
  selectScheme(isDark.value ? 'light' : 'dark');
};

const onChangeOsScheme = (event: MediaQueryListEvent): void => {
  selectScheme(event.matches ? 'dark' : 'light');
};

// 別のタブで切り替えたとき。保存値が消されたときは OS の設定に戻る
const onStorage = (event: StorageEvent): void => {
  if (event.key !== props.storageKey) {
    return;
  }
  applyScheme(isColorScheme(event.newValue) ? event.newValue : osScheme());
};

onMounted(() => {
  mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  applyScheme(storedScheme() ?? osScheme());
  mediaQuery.addEventListener('change', onChangeOsScheme);
  window.addEventListener('storage', onStorage);
});

onBeforeUnmount(() => {
  mediaQuery?.removeEventListener('change', onChangeOsScheme);
  window.removeEventListener('storage', onStorage);
});
</script>

<style>
:where(.dwui-dark-mode-selector) {
  position: relative;
  display: inline-block;
  vertical-align: top;
  width: 3.85em;
  height: 1.65em;
  padding: 0;
  border: none;
  border-radius: 0.85em;
  background-color: transparent;
  background-image: none;
  color: inherit;
  font: inherit;
  line-height: 0;
  cursor: pointer;
}

:where(.dwui-dark-mode-selector-track) {
  position: relative;
  display: block;
  height: inherit;
  border-radius: inherit;
  background: var(--dwui-background-dark-mode-selector, azure);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.12), inset 0 0 2px rgba(0, 0, 0, 0.15);
  font-size: 0.85em;
  transition: background 0.15s ease-out;
}

:where(.dwui-dark-mode-selector[aria-checked='true'] > .dwui-dark-mode-selector-track) {
  background: var(--dwui-background-dark-mode-selector-checked, darkslategray);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15), inset 0 0 3px rgba(0, 0, 0, 0.2);
}

:where(.dwui-dark-mode-selector-icon-light, .dwui-dark-mode-selector-icon-dark) {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  display: inline-flex;
  align-items: center;
  line-height: 1;
  transition: opacity 0.15s ease-out;
}

:where(.dwui-dark-mode-selector-icon-light) {
  right: 0.6em;
}

:where(.dwui-dark-mode-selector-icon-dark) {
  left: 0.6em;
  opacity: 0;
}

:where(.dwui-dark-mode-selector[aria-checked='true'] .dwui-dark-mode-selector-icon-light) {
  opacity: 0;
}

:where(.dwui-dark-mode-selector[aria-checked='true'] .dwui-dark-mode-selector-icon-dark) {
  opacity: 1;
}

:where(.dwui-dark-mode-selector-handle) {
  position: absolute;
  top: 0.075em;
  left: 0;
  width: 1.5em;
  height: 1.5em;
  border-radius: 0.75em;
  background: var(--dwui-background-dark-mode-selector-handle, linear-gradient(0.25turn, #888484 0%, #b4abab 50%, #888484 100%));
  box-shadow: 1px 1px 5px rgba(0, 0, 0, 0.2);
  transition: left 0.15s ease-out;
}

:where(.dwui-dark-mode-selector[aria-checked='true'] > .dwui-dark-mode-selector-handle) {
  left: calc(3.85em - 1.5em - 0.075em);
  box-shadow: -1px 1px 5px rgba(0, 0, 0, 0.2);
}

:where(.dwui-dark-mode-selector:disabled) {
  opacity: 0.5;
  cursor: not-allowed;
}

:where(.dwui-dark-mode-selector:focus-visible) {
  outline: var(--dwui-outline-width-focus-ring, 2px) solid var(--dwui-outline-color-focus-ring, Highlight);
  outline-offset: var(--dwui-outline-offset-focus-ring, 2px);
}
</style>
