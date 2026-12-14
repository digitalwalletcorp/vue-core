import { h, render } from 'vue';
import type { ClassValue, StyleValue } from 'vue';
import ScreenLoading from '@/screen-loading.vue';
import { getDefaultAppContext } from '@/helpers/vue-core-options';

export interface ShowScreenLoadingOptions {
  /** ローディングのルート要素に付けるクラス */
  class?: ClassValue;
  /** ローディングのルート要素に付けるスタイル */
  style?: StyleValue;
}

/** showScreenLoading が返す、表示中のローディングを閉じるためのハンドル */
export interface ScreenLoadingHandle {
  /** ローディングを閉じて取り外す */
  close: () => void;
}

/**
 * ScreenLoading を body の末尾に描画して表示する。
 * テンプレートに置けない処理(API 呼び出しの前後など)から呼ぶためのもので、ブラウザでのみ動作する
 *
 * @param {ShowScreenLoadingOptions} [options]
 * @returns {ScreenLoadingHandle}
 */
export function showScreenLoading(options?: ShowScreenLoadingOptions): ScreenLoadingHandle {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const close = () => {
    render(null, container);
    container.remove();
  };
  const vnode = h(ScreenLoading, {
    ...options,
    loading: true
  });
  vnode.appContext = getDefaultAppContext() ?? null;
  render(vnode, container);
  return { close };
}
