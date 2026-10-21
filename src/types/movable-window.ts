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
