import type { ClassValue, StyleValue } from 'vue';

/** snackbar を表示する画面上の位置 */
export type SnackbarPlacement = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end';

/** 同じ表示領域に並べる向き。overlap は同じ位置に重ねて新しいものを前面に出し、column は縦に積み、row は横に並べて端で折り返す */
export type SnackbarDirection = 'overlap' | 'column' | 'row';

/** 表示領域に並べる snackbar 1件分の内容 */
export interface SnackbarItem {
  id: number;
  message: string;
  title?: string;
  label?: string;
  timestamp?: string;
  clearable: boolean;
  clearLabel: string;
  class?: ClassValue;
  style?: StyleValue;
}
