import { defineComponent, getCurrentInstance, h, onBeforeUnmount, ref, render } from 'vue';
import type { AppContext, ClassValue, Component, StyleValue } from 'vue';
import OverlayBox from '@/overlay-box.vue';
import type { MovableWindowContentProps, MovableWindowHandle } from '@/types/movable-window';

/** showOverlayBox が中身のコンポーネントに props として渡す関数 */
export type OverlayBoxContentProps = MovableWindowContentProps;

/** showOverlayBox が返す、表示中のボックスを操作するためのハンドル */
export type OverlayBoxHandle = MovableWindowHandle;

export interface ShowOverlayBoxOptions {
  /** 見出し */
  title?: string;
  /** ドラッグで移動するときに掴む範囲 */
  dragMode?: 'body' | 'header';
  /** 暗幕のクリックで閉じる */
  backdropClosing?: boolean;
  /** 閉じるボタンの読み上げ名 */
  closeLabel?: string;
  /** ボックスのルート要素に付けるクラス */
  class?: ClassValue;
  /** ボックスのルート要素に付けるスタイル */
  style?: StyleValue;
  /**
   * 中身のコンポーネントに引き継ぐアプリのコンテキスト。
   * 中身でアプリに登録したプラグイン・コンポーネント・provide を使う場合に渡す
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
  const container = document.createElement('div');
  document.body.appendChild(container);
  const open = ref(true);
  const loading = ref(false);

  const handle: OverlayBoxHandle = {
    close: () => {
      open.value = false;
    },
    setLoading: (value: boolean) => {
      loading.value = value;
    }
  };

  const Host = defineComponent(() => {
    return () => h(OverlayBox, {
      ...boxProps,
      open: open.value,
      loading: loading.value,
      'onUpdate:open': (value: boolean) => {
        open.value = value;
      },
      'onEmit:close': () => {
        openedHandles.delete(handle);
        render(null, container);
        container.remove();
        onClosed?.();
        onClose?.();
      }
    }, {
      default: () => h(component, {
        ...props,
        close: handle.close,
        setLoading: handle.setLoading
      })
    });
  });

  const vnode = h(Host);
  if (appContext) {
    vnode.appContext = appContext;
  }
  render(vnode, container);
  openedHandles.add(handle);
  return handle;
};

/**
 * OverlayBox を body の末尾に描画し、中身にコンポーネントを表示する。
 * 中身のコンポーネントには、渡した props に加えて close と setLoading を props として渡す。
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
  const instance = getCurrentInstance();
  if (!instance) {
    throw new Error('useOverlayBox() must be called inside setup().');
  }
  const ownedHandles = new Set<OverlayBoxHandle>();

  onBeforeUnmount(() => {
    for (const handle of ownedHandles) {
      handle.close();
    }
  });

  return {
    showOverlayBox: (component, props, options) => {
      const handle = mountOverlayBox(component, props, {
        appContext: instance.appContext,
        ...options
      }, () => {
        ownedHandles.delete(handle);
      });
      ownedHandles.add(handle);
      return handle;
    }
  };
}
