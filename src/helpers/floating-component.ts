import { h } from 'vue';
import type { AppContext, ClassValue, Component, StyleValue, VNode } from 'vue';
import FloatingComponent from '@/internal/floating-component.vue';
import { mountWindow, useWindowOwner } from '@/internal/window-control';
import type { MovableWindowContentProps, MovableWindowDragMode, MovableWindowHandle } from '@/internal/window-control';

/** showFloatingComponent が中身のコンポーネントに props として渡す関数 */
export type FloatingComponentContentProps = MovableWindowContentProps;

/** showFloatingComponent / showFloatingMessage が返す、表示中のウィンドウを操作するためのハンドル */
export type FloatingComponentHandle = MovableWindowHandle;

export interface ShowFloatingComponentOptions {
  /** 見出し */
  title?: string;
  /** この要素の下に開く。下に収まらなければ上に開く。未指定ならページの表示中の左上に開く */
  anchor?: HTMLElement;
  /** ドラッグで移動するときに掴む範囲 */
  dragMode?: MovableWindowDragMode;
  /** 閉じるボタンの読み上げ名 */
  closeLabel?: string;
  /** 見出しにコピーボタンを置き、この値をコピーする。関数を渡すとクリック時に呼び出して値を得る */
  copyValue?: string | number | (() => string | number);
  /** コピーボタンの読み上げ名 */
  copyLabel?: string;
  /** ウィンドウのダブルクリックで閉じる */
  closeOnDblClick?: boolean;
  /** 開いている間、背面のページをスクロールさせない */
  lockScroll?: boolean;
  /** 初期の幅・高さ(px) */
  initialSize?: {
    width?: number;
    height?: number;
  };
  /** ウィンドウに付けるクラス */
  class?: ClassValue;
  /** ウィンドウに付けるスタイル */
  style?: StyleValue;
  /** 見出しに付けるクラス */
  headerClass?: ClassValue;
  /** 見出しに付けるスタイル */
  headerStyle?: StyleValue;
  /**
   * 中身のコンポーネントに引き継ぐアプリのコンテキスト。
   * 中身でアプリに登録したプラグイン・コンポーネント・provide を使う場合に渡す
   */
  appContext?: AppContext;
  /** ウィンドウが閉じ終わって取り外されたときに呼ぶ関数。ハンドル・利用者の操作・closeAllFloatingComponents のどれで閉じても呼ぶ */
  onClose?: () => void;
}

export interface ShowFloatingMessageOptions extends ShowFloatingComponentOptions {
  /** trueを指定した場合、文字列をHTMLとして表示する。オブジェクトには影響しない */
  html?: boolean;
}

const openedHandles = new Set<FloatingComponentHandle>();

/**
 * FloatingComponent を body の末尾に描画する
 *
 * @param {(content: FloatingComponentContentProps) => VNode} renderContent 中身を描画する関数
 * @param {ShowFloatingComponentOptions} [options]
 * @param {() => void} [onClosed] 閉じ終わったときに呼ぶ関数
 * @returns {FloatingComponentHandle}
 */
const mountFloatingComponent = (
  renderContent: (content: FloatingComponentContentProps) => VNode,
  options?: ShowFloatingComponentOptions,
  onClosed?: () => void
): FloatingComponentHandle => {
  const { appContext, onClose, ...windowProps } = options ?? {};
  return mountWindow((stateProps, handle) => h(FloatingComponent, {
    closeLabel: 'Close',
    copyLabel: 'Copy',
    closeOnDblClick: false,
    lockScroll: false,
    ...windowProps,
    ...stateProps
  }, {
    default: () => renderContent(handle)
  }), { appContext, onClose, onClosed }, openedHandles);
};

const renderComponent = (component: Component, props?: Record<string, unknown>) => (content: FloatingComponentContentProps): VNode => {
  return h(component, {
    ...props,
    ...content
  });
};

const toMessageText = (message: string | object): string => {
  return typeof message === 'string' ? message : JSON.stringify(message, null, 2);
};

const renderMessage = (message: string | object, html: boolean | undefined) => (): VNode => {
  if (html && typeof message === 'string') {
    return h('div', { class: 'dwui-floating-component-message', innerHTML: message });
  }
  return h('div', { class: 'dwui-floating-component-message' }, toMessageText(message));
};

/**
 * FloatingComponent を body の末尾に描画し、中身にコンポーネントを表示する。
 * 中身のコンポーネントには、渡した props に加えて close と setLoading を props として渡す。
 * ブラウザでのみ動作する
 *
 * @param {Component} component 中身に表示するコンポーネント
 * @param {Record<string, unknown>} [props] 中身のコンポーネントに渡す props
 * @param {ShowFloatingComponentOptions} [options]
 * @returns {FloatingComponentHandle}
 */
export function showFloatingComponent(component: Component, props?: Record<string, unknown>, options?: ShowFloatingComponentOptions): FloatingComponentHandle {
  return mountFloatingComponent(renderComponent(component, props), options);
}

/**
 * FloatingComponent を body の末尾に描画し、中身に文字列を表示する。
 * 文字列は改行や空白をそのまま表示し、html を指定すれば HTML として表示する。オブジェクトは整形した JSON で表示する。
 * 見出しのコピーボタンは、copyValue を指定しなければ渡した文字列をコピーする。
 * ブラウザでのみ動作する
 *
 * @param {string | object} message 表示する文字列またはオブジェクト
 * @param {ShowFloatingMessageOptions} [options]
 * @returns {FloatingComponentHandle}
 */
export function showFloatingMessage(message: string | object, options?: ShowFloatingMessageOptions): FloatingComponentHandle {
  const { html, ...windowOptions } = options ?? {};
  return mountFloatingComponent(renderMessage(message, html), {
    copyValue: toMessageText(message),
    ...windowOptions
  });
}

/**
 * 開いている FloatingComponent をすべて閉じる
 */
export function closeAllFloatingComponents(): void {
  for (const handle of [...openedHandles]) {
    handle.close();
  }
}

/**
 * 呼び出したコンポーネントに結び付けて FloatingComponent を開く関数を返す。
 * 開いたウィンドウは、呼び出したコンポーネントがアンマウントされると閉じる。
 * appContext を指定しなければ、呼び出したコンポーネントのアプリのコンテキストを中身に引き継ぐ。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @returns {{ showFloatingComponent: typeof showFloatingComponent; showFloatingMessage: typeof showFloatingMessage }}
 */
export function useFloatingComponent(): {
  showFloatingComponent: typeof showFloatingComponent;
  showFloatingMessage: typeof showFloatingMessage;
} {
  const owner = useWindowOwner('useFloatingComponent');

  const withOwner = (options?: ShowFloatingComponentOptions): ShowFloatingComponentOptions => {
    return {
      appContext: owner.appContext,
      ...options
    };
  };

  return {
    showFloatingComponent: (component, props, options) => {
      return owner.own((onClosed) => mountFloatingComponent(renderComponent(component, props), withOwner(options), onClosed));
    },
    showFloatingMessage: (message, options) => {
      const { html, ...windowOptions } = options ?? {};
      return owner.own((onClosed) => mountFloatingComponent(renderMessage(message, html), withOwner({
        copyValue: toMessageText(message),
        ...windowOptions
      }), onClosed));
    }
  };
}
