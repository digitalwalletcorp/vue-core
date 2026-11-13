import { h } from 'vue';
import type { AppContext, ClassValue, Component, StyleValue } from 'vue';
import OverlayBox from '@/overlay-box.vue';
import type { LabelText } from '@/helpers/label';
import { mountWindow, unwrapProps, useWindowOwner } from '@/internal/window-control';
import type { MovableWindowContentProps, MovableWindowDragMode, MovableWindowHandle } from '@/internal/window-control';

/** 開いている OverlayBox を開いた順に持つ。Esc では最後に開いたものだけを閉じる */
export const openedOverlayBoxes: symbol[] = [];

/** showOverlayBox が中身のコンポーネントに props として渡す関数 */
export type OverlayBoxContentProps = MovableWindowContentProps;

/** showOverlayBox が返す、表示中のボックスを操作するためのハンドル */
export type OverlayBoxHandle = MovableWindowHandle;

export interface ShowOverlayBoxOptions {
  /** 見出し。言語切替に追従させる場合は関数で渡す */
  title?: LabelText;
  /** ドラッグで移動するときに掴む範囲 */
  dragMode?: MovableWindowDragMode;
  /** 暗幕のクリックで閉じる */
  closeOnBackdrop?: boolean;
  /** 閉じるボタンの読み上げ名。言語切替に追従させる場合は関数で渡す */
  closeLabel?: LabelText;
  /** ボックスのルート要素に付けるクラス */
  class?: ClassValue;
  /** ボックスのルート要素に付けるスタイル */
  style?: StyleValue;
  /**
   * 中身のコンポーネントに引き継ぐアプリのコンテキスト。未指定なら VueCore を登録したアプリのコンテキストを使う。
   * 中身でアプリに登録したプラグイン・コンポーネント・provide を使う場合に要る
   */
  appContext?: AppContext;
  /** ボックスが閉じ終わって取り外されたときに呼ぶ関数。ハンドル・利用者の操作・closeAllOverlayBoxes のどれで閉じても呼ぶ */
  onClose?: () => void;
}

const openedHandles = new Set<OverlayBoxHandle>();

/**
 * OverlayBox を body の末尾に描画し、中身にコンポーネントを表示する
 *
 * @param {Component} component 中身に表示するコンポーネント
 * @param {Record<string, unknown>} [props] 中身のコンポーネントに渡す props
 * @param {ShowOverlayBoxOptions} [options]
 * @param {() => void} [onClosed] 閉じ終わったときに呼ぶ関数
 * @returns {OverlayBoxHandle}
 */
const mountOverlayBox = (
  component: Component,
  props?: Record<string, unknown>,
  options?: ShowOverlayBoxOptions,
  onClosed?: () => void
): OverlayBoxHandle => {
  const { appContext, onClose, ...boxProps } = options ?? {};
  return mountWindow((windowProps, handle) => h(OverlayBox, {
    ...boxProps,
    ...windowProps
  }, {
    default: () => h(component, {
      ...unwrapProps(props),
      close: handle.close,
      setLoading: handle.setLoading
    })
  }), { appContext, onClose, onClosed }, openedHandles);
};

/**
 * OverlayBox を body の末尾に描画し、中身にコンポーネントを表示する。
 * 中身のコンポーネントには、渡した props に加えて close と setLoading を props として渡す。
 * props の直下に ref / computed を渡すと値に置き換えて渡し、その変化に中身が追従する。
 * テンプレートに置けない処理(ボタンのクリックで画面を開くなど)から呼ぶためのもので、ブラウザでのみ動作する
 *
 * @param {Component} component 中身に表示するコンポーネント
 * @param {Record<string, unknown>} [props] 中身のコンポーネントに渡す props
 * @param {ShowOverlayBoxOptions} [options]
 * @returns {OverlayBoxHandle}
 */
export function showOverlayBox(component: Component, props?: Record<string, unknown>, options?: ShowOverlayBoxOptions): OverlayBoxHandle {
  return mountOverlayBox(component, props, options);
}

/**
 * 開いている OverlayBox をすべて閉じる
 */
export function closeAllOverlayBoxes(): void {
  for (const handle of [...openedHandles]) {
    handle.close();
  }
}

/**
 * 呼び出したコンポーネントに結び付けて OverlayBox を開く関数を返す。
 * 開いたボックスは、呼び出したコンポーネントがアンマウントされると閉じる。
 * appContext を指定しなければ、呼び出したコンポーネントのアプリのコンテキストを中身に引き継ぐ。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @returns {{ showOverlayBox: typeof showOverlayBox }}
 */
export function useOverlayBox(): { showOverlayBox: typeof showOverlayBox } {
  const owner = useWindowOwner('useOverlayBox');
  return {
    showOverlayBox: (component, props, options) => {
      return owner.own((onClosed) => mountOverlayBox(component, props, {
        appContext: owner.appContext,
        ...options
      }, onClosed));
    }
  };
}
