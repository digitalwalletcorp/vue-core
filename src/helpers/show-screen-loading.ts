import { h, render } from 'vue';
import ScreenLoading from '@/screen-loading.vue';

/** showScreenLoading が返す、表示中のローディングを閉じるためのハンドル */
export interface ScreenLoadingHandle {
  /** ローディングを閉じて取り外す */
  close: () => void;
}

/**
 * ScreenLoading を body の末尾に描画して表示する。
 * テンプレートに置けない処理(API 呼び出しの前後など)から呼ぶためのもので、ブラウザでのみ動作する
 *
 * @returns {ScreenLoadingHandle}
 */
export function showScreenLoading(): ScreenLoadingHandle {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const close = () => {
    render(null, container);
    container.remove();
  };
  render(h(ScreenLoading, { loading: true }), container);
  return { close };
}
