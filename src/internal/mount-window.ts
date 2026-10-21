import { defineComponent, getCurrentInstance, h, onBeforeUnmount, ref, render } from 'vue';
import type { AppContext, VNode } from 'vue';
import type { MovableWindowHandle } from '@/types/movable-window';

/** ウィンドウのコンポーネントに渡す、開閉とローディングの props とリスナー */
export interface WindowProps {
  open: boolean;
  loading: boolean;
  'onUpdate:open': (value: boolean) => void;
  'onEmit:close': () => void;
}

export interface MountWindowOptions {
  /** 中身に引き継ぐアプリのコンテキスト */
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
  if (options.appContext) {
    vnode.appContext = options.appContext;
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
