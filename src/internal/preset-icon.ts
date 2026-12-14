import type { Component } from 'vue';
import { SvgCircle, SvgDiamond, SvgPushpin, SvgRoundPushpin, SvgSquare } from '@digitalwalletcorp/vue-svg-icons';

/** 名前で選べるアイコン。PageSection の見出しとメッセージの行頭で使う */
export type PresetIcon = 'diamond' | 'circle' | 'square' | 'pushpin' | 'round-pushpin';

/** diamond・circle・square の大きさ */
export type PresetIconVariant = 'large' | 'medium' | 'small';

/**
 * 名前で選べるアイコン。shape が true のものは、大きさと色を受け取る
 * 既定の色は、アイコン側の既定値が変わっても変わらないようにここで持つ
 */
const PRESET_ICONS: Record<PresetIcon, { component: Component; shape: boolean; color?: string }> = {
  'diamond': { component: SvgDiamond, shape: true, color: '#1a44b6' },
  'circle': { component: SvgCircle, shape: true, color: '#e78b2f' },
  'square': { component: SvgSquare, shape: true, color: '#d13a2b' },
  'pushpin': { component: SvgPushpin, shape: false },
  'round-pushpin': { component: SvgRoundPushpin, shape: false }
};

/**
 * 名前で選べるアイコンか判定する
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isPresetIcon = (value: unknown): value is PresetIcon => typeof value === 'string' && Object.hasOwn(PRESET_ICONS, value);

/**
 * 名前で選んだアイコンの、描画するコンポーネントと渡す props を得る
 *
 * @param {PresetIcon} icon
 * @param {PresetIconVariant} [variant] diamond・circle・square の大きさ。未指定ならアイコンの既定値
 * @param {string} [color] diamond・circle・square の色。未指定ならアイコンごとの既定の色
 * @returns {{ component: Component; props: Record<string, unknown> }}
 */
export const resolvePresetIcon = (icon: PresetIcon, variant?: PresetIconVariant, color?: string): { component: Component; props: Record<string, unknown> } => {
  const preset = PRESET_ICONS[icon];
  return {
    component: preset.component,
    props: preset.shape
      ? {
        variant,
        color: color ?? preset.color
      }
      : {}
  };
};
