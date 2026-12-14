import { onBeforeUnmount, reactive, ref } from 'vue';
import type { Ref } from 'vue';
import type { MovableWindowDragMode } from '@/internal/window-control';

/** リサイズで掴んでいる角 */
export type MovableWindowCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

interface MovableWindowOptions<T extends HTMLElement = HTMLElement> {
  /** ウィンドウ本体の要素。ドラッグ終了時に画面内へ戻す判定と、リサイズの起点の寸法に使う */
  target: Ref<T | undefined>;
  /** ドラッグモードを返す関数。'body' / 'header' のどちらでもない場合はドラッグできない */
  dragMode: () => MovableWindowDragMode | undefined;
  /** リサイズ時の最小幅(px) */
  minWidth?: number;
  /** リサイズ時の最小高さ(px) */
  minHeight?: number;
  /**
   * ドラッグ終了時に下端も画面内へ戻すか。
   * スクロールで領域が広がる通常のページ上では false、画面に固定したウィンドウでは true にする
   */
  clampBottom?: boolean;
}

/**
 * ウィンドウのドラッグによる移動と、角のつまみによるリサイズを扱う。
 * マウス・タッチ・ペンを Pointer Events でまとめて扱う。
 * 位置・サイズのリアクティブな状態と、テンプレートの pointerdown に結び付ける開始ハンドラを返す。
 * 初期位置・初期サイズは呼び出し側が決める
 *
 * @param {MovableWindowOptions<T>} options
 */
export function useMovableWindow<T extends HTMLElement = HTMLElement>(options: MovableWindowOptions<T>) {
  const minWidth = options.minWidth ?? 20;
  const minHeight = options.minHeight ?? 20;

  const moving = ref(false);
  const resizing = ref(false);

  const currentPosition = reactive({
    x: 0,
    y: 0
  });

  /** 幅・高さ(px)。-1 は寸法を指定せず中身に合わせる */
  const currentRect = reactive({
    width: -1,
    height: -1
  });

  /** 操作中のポインタ。2本目の指など、別のポインタの動きを拾わないようにする */
  let activePointerId: number | null = null;
  let resizingCorner: MovableWindowCorner = 'bottom-right';
  let previousPointer = {
    x: 0,
    y: 0
  };

  const onPointerMove = (event: PointerEvent): void => {
    if (event.pointerId !== activePointerId) {
      return;
    }
    event.preventDefault();
    const movementX = event.clientX - previousPointer.x;
    const movementY = event.clientY - previousPointer.y;
    previousPointer = {
      x: event.clientX,
      y: event.clientY
    };
    if (moving.value) {
      currentPosition.x += movementX;
      currentPosition.y += movementY;
    } else if (resizing.value) {
      // 左・上の辺を掴んでいるときは、実際に縮んだ分だけ位置をずらす。最小サイズに当たったら位置も止まる
      if (resizingCorner.endsWith('left')) {
        const width = Math.max(minWidth, currentRect.width - movementX);
        currentPosition.x += currentRect.width - width;
        currentRect.width = width;
      } else {
        currentRect.width = Math.max(minWidth, currentRect.width + movementX);
      }
      if (resizingCorner.startsWith('top')) {
        const height = Math.max(minHeight, currentRect.height - movementY);
        currentPosition.y += currentRect.height - height;
        currentRect.height = height;
      } else {
        currentRect.height = Math.max(minHeight, currentRect.height + movementY);
      }
    }
  };

  /**
   * ドラッグで画面の外へ出しすぎたウィンドウを、掴める位置まで戻す
   */
  const clampPosition = (): void => {
    const width = options.target.value?.getBoundingClientRect().width || 0;
    if (currentPosition.x < 40 - width) {
      currentPosition.x = 40 - width;
    }
    if (window.innerWidth - 40 < currentPosition.x) {
      currentPosition.x = window.innerWidth - 40;
    }
    if (currentPosition.y < 0) {
      currentPosition.y = 0;
    }
    if (options.clampBottom && window.innerHeight - 20 < currentPosition.y) {
      currentPosition.y = window.innerHeight - 20;
    }
  };

  const onPointerEnd = (event: PointerEvent): void => {
    if (event.pointerId !== activePointerId) {
      return;
    }
    const wasMoving = moving.value;
    teardown();
    if (wasMoving) {
      clampPosition();
    }
  };

  /**
   * 登録中のドラッグ・リサイズのリスナーをすべて解除する。
   * アンマウントを待たずに解除したいとき(ウィンドウを閉じたときなど)に呼ぶ
   */
  const teardown = (): void => {
    document.removeEventListener('pointermove', onPointerMove, true);
    document.removeEventListener('pointerup', onPointerEnd, true);
    document.removeEventListener('pointercancel', onPointerEnd, true);
    activePointerId = null;
    moving.value = false;
    resizing.value = false;
  };

  const start = (event: PointerEvent): void => {
    teardown();
    activePointerId = event.pointerId;
    // 押した位置を移動量の起点にする。起点が無いと最初の移動量が捨てられる
    previousPointer = {
      x: event.clientX,
      y: event.clientY
    };
    document.addEventListener('pointermove', onPointerMove, true);
    document.addEventListener('pointerup', onPointerEnd, true);
    document.addEventListener('pointercancel', onPointerEnd, true);
  };

  /**
   * ウィンドウ全体を掴んだときのドラッグ開始
   *
   * @param {PointerEvent} event
   */
  const onDragStart = (event: PointerEvent): void => {
    if (event.isPrimary && options.dragMode() === 'body') {
      start(event);
      moving.value = true;
    }
  };

  /**
   * ヘッダを掴んだときのドラッグ開始
   *
   * @param {PointerEvent} event
   */
  const onDragHeaderStart = (event: PointerEvent): void => {
    if (event.isPrimary && options.dragMode() === 'header') {
      start(event);
      moving.value = true;
    }
  };

  /**
   * リサイズ開始
   *
   * @param {PointerEvent} event
   * @param {MovableWindowCorner} [corner] 掴んだ角。既定は右下
   */
  const onResizeStart = (event: PointerEvent, corner: MovableWindowCorner = 'bottom-right'): void => {
    if (!event.isPrimary) {
      return;
    }
    resizingCorner = corner;
    // 幅・高さが未指定(-1)のままだと移動量を足す起点が無く最小サイズに潰れるため、実寸を起点にする
    const rect = options.target.value?.getBoundingClientRect();
    if (rect) {
      if (currentRect.width < 0) {
        currentRect.width = rect.width;
      }
      if (currentRect.height < 0) {
        currentRect.height = rect.height;
      }
    }
    start(event);
    resizing.value = true;
  };

  onBeforeUnmount(teardown);

  return {
    moving,
    resizing,
    currentPosition,
    currentRect,
    onDragStart,
    onDragHeaderStart,
    onResizeStart,
    teardown
  };
}
