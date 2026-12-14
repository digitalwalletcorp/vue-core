import { defineComponent, getCurrentInstance, h, onBeforeUnmount, ref, render, unref } from 'vue';
import type { AppContext, Ref, VNode } from 'vue';
import { getDefaultAppContext } from '@/helpers/vue-core-options';

/** ドラッグで移動するときに掴む範囲。body はウィンドウ全体、header は見出しだけ */
export type MovableWindowDragMode = 'body' | 'header';

/** showOverlayBox / showFloatingComponent が中身のコンポーネントに props として渡す関数 */
export interface MovableWindowContentProps {
  /** ウィンドウを閉じる */
  close: () => void;
  /** ウィンドウのローディング表示を切り替える */
  setLoading: (loading: boolean) => void;
}

/** showOverlayBox / showFloatingComponent が返す、表示中のウィンドウを操作するためのハンドル */
export interface MovableWindowHandle {
  /** ウィンドウを閉じ、閉じ終わったら取り外す */
  close: () => void;
  /** ウィンドウのローディング表示を切り替える */
  setLoading: (loading: boolean) => void;
}

/** 開いているウィンドウ(OverlayBox / FloatingComponent)の重なり順。背面から前面の順に並べる */
const windowOrders: Ref<number>[] = [];

/**
 * 重なり順を 1 からの連番に振り直す。
 * 番号を増やし続けると z-index が他の階層(snackbar など)に届くため、開いているウィンドウの数に収める
 */
const renumberWindowOrders = (): void => {
  windowOrders.forEach((order, index) => {
    order.value = index + 1;
  });
};

/**
 * ウィンドウを最前面にする。開いたときと、押されたときに呼ぶ
 *
 * @param {Ref<number>} order ウィンドウの重なり順。最前面の番号に書き換える
 */
export const bringWindowToFront = (order: Ref<number>): void => {
  const index = windowOrders.indexOf(order);
  if (0 <= index) {
    windowOrders.splice(index, 1);
  }
  windowOrders.push(order);
  renumberWindowOrders();
};

/**
 * 閉じたウィンドウを重なり順から外す。
 * 閉じるアニメーションの間に背面へ回らないよう、外したウィンドウ自身の番号は変えない
 *
 * @param {Ref<number>} order ウィンドウの重なり順
 */
export const releaseWindowOrder = (order: Ref<number>): void => {
  const index = windowOrders.indexOf(order);
  if (0 <= index) {
    windowOrders.splice(index, 1);
    renumberWindowOrders();
  }
};

/** ウィンドウのコンポーネントに渡す、開閉とローディングの props とリスナー */
export interface WindowProps {
  open: boolean;
  loading: boolean;
  'onUpdate:open': (value: boolean) => void;
  'onEmit:close': () => void;
}

/**
 * 中身のコンポーネントに渡す props の直下の ref / computed を値に置き換える。
 * 描画のたびに呼ぶことで、渡した ref の変化に中身が追従する
 *
 * @param {Record<string, unknown>} [props]
 * @returns {Record<string, unknown>}
 */
export function unwrapProps(props?: Record<string, unknown>): Record<string, unknown> {
  const unwrapped: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(props ?? {})) {
    unwrapped[key] = unref(value);
  }
  return unwrapped;
}

export interface MountWindowOptions {
  /** 中身に引き継ぐアプリのコンテキスト。未指定なら VueCore を登録したアプリのコンテキストを使う */
  appContext?: AppContext;
  /** 利用者が指定した、閉じ終わったときに呼ぶ関数 */
  onClose?: () => void;
  /** 呼び出し側(use 系)が、閉じ終わったときに呼ぶ関数 */
  onClosed?: () => void;
}

/**
 * ウィンドウ(OverlayBox / FloatingComponent)を body の末尾に描画し、閉じ終わったら取り外す。
 * 何をどう描くかは renderWindow に任せ、開閉・ローディング・取り外しの共通処理だけを持つ
 *
 * @param {(props: WindowProps, handle: MovableWindowHandle) => VNode} renderWindow ウィンドウを描画する関数
 * @param {MountWindowOptions} options
 * @param {Set<MovableWindowHandle>} opened 開いているハンドルの集合。closeAll 系で使う
 * @returns {MovableWindowHandle}
 */
export function mountWindow(
  renderWindow: (props: WindowProps, handle: MovableWindowHandle) => VNode,
  options: MountWindowOptions,
  opened: Set<MovableWindowHandle>
): MovableWindowHandle {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const open = ref(true);
  const loading = ref(false);

  const handle: MovableWindowHandle = {
    close: () => {
      open.value = false;
    },
    setLoading: (value: boolean) => {
      loading.value = value;
    }
  };

  const Host = defineComponent(() => {
    return () => renderWindow({
      open: open.value,
      loading: loading.value,
      'onUpdate:open': (value: boolean) => {
        open.value = value;
      },
      'onEmit:close': () => {
        opened.delete(handle);
        render(null, container);
        container.remove();
        options.onClosed?.();
        options.onClose?.();
      }
    }, handle);
  });

  const vnode = h(Host);
  const context = options.appContext ?? getDefaultAppContext();
  if (context) {
    vnode.appContext = context;
  }
  render(vnode, container);
  opened.add(handle);
  return handle;
}

/**
 * 呼び出したコンポーネントに結び付けてウィンドウを開くための共通処理。
 * 開いたウィンドウはコンポーネントのアンマウント時に閉じ、中身にはコンポーネントのアプリのコンテキストを引き継ぐ。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @param {string} hookName setup の外で呼ばれたときのエラーに出す関数名
 * @returns {{ appContext: AppContext; own: (open: (onClosed: () => void) => MovableWindowHandle) => MovableWindowHandle }}
 */
export function useWindowOwner(hookName: string): {
  appContext: AppContext;
  own: (open: (onClosed: () => void) => MovableWindowHandle) => MovableWindowHandle;
} {
  const instance = getCurrentInstance();
  if (!instance) {
    throw new Error(`${hookName}() must be called inside setup().`);
  }
  const ownedHandles = new Set<MovableWindowHandle>();

  onBeforeUnmount(() => {
    for (const handle of ownedHandles) {
      handle.close();
    }
  });

  return {
    appContext: instance.appContext,
    own: (open) => {
      const handle = open(() => {
        ownedHandles.delete(handle);
      });
      ownedHandles.add(handle);
      return handle;
    }
  };
}
