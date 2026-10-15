/** モーダルダイアログの種類 */
export type ModalDialogType = 'info' | 'confirm' | 'warn' | 'error';

/** モーダルダイアログに並べるボタンの種類 */
export type ModalDialogButton = 'ok' | 'yes' | 'no' | 'cancel';

/** モーダルダイアログを閉じたボタン。Esc で閉じたときは cancel */
export type ModalDialogResult = ModalDialogButton;

/** モーダルダイアログに表示する画像。文字列は画像の URL */
export type ModalDialogImage = string | {
  /** 画像の URL */
  src: string;
  /** 代替テキスト */
  alt: string;
};
