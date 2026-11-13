import { h, render } from 'vue';
import type { AppContext, ClassValue, Component, StyleValue } from 'vue';
import ModalDialog from '@/modal-dialog.vue';
import type { LabelText } from '@/helpers/label';
import { getDefaultAppContext } from '@/helpers/vue-core-options';

/** モーダルダイアログに表示するメッセージ。オブジェクトは整形した JSON 風のテキストで表示する。言語切替に追従させる場合は、描画のたびに呼ばれる関数で渡す */
export type ModalDialogMessage = string | object | (() => string);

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

export interface ShowModalDialogOptions {
  /** ダイアログの種類 */
  type?: ModalDialogType;
  /** 見出し。言語切替に追従させる場合は関数で渡す */
  title?: LabelText;
  /** true の場合、見出しとメッセージを HTML として表示する */
  html?: boolean;
  /** メッセージの下に並べる画像 */
  image?: ModalDialogImage | ModalDialogImage[];
  /** 種類ごとのアイコンに代えて表示するコンポーネント */
  icon?: Component;
  /** 左から順に並べるボタン。未指定なら confirm は Yes と No、それ以外は OK */
  buttons?: ModalDialogButton[];
  /** OK ボタンの文字。言語切替に追従させる場合は関数で渡す */
  okLabel?: LabelText;
  /** Yes ボタンの文字 */
  yesLabel?: LabelText;
  /** No ボタンの文字 */
  noLabel?: LabelText;
  /** Cancel ボタンの文字 */
  cancelLabel?: LabelText;
  /** ダイアログに付けるクラス */
  class?: ClassValue;
  /** ダイアログに付けるスタイル */
  style?: StyleValue;
  /**
   * ダイアログに引き継ぐアプリのコンテキスト。未指定なら VueCore を登録したアプリのコンテキストを使う。
   * icon やメッセージの関数でアプリに登録したプラグイン・コンポーネント・provide を使う場合に要る
   */
  appContext?: AppContext;
}

/**
 * ModalDialog を body の末尾に描画して開き、閉じたら取り外す。ブラウザでのみ動作する
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ。配列なら1要素を1段落として表示する
 * @param {ShowModalDialogOptions} [options]
 * @returns {Promise<ModalDialogResult>} 閉じたボタン
 */
export function showModalDialog(message: ModalDialogMessage | ModalDialogMessage[], options?: ShowModalDialogOptions): Promise<ModalDialogResult> {
  const { icon, appContext, ...dialogProps } = options ?? {};
  return new Promise((resolve) => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const vnode = h(ModalDialog, {
      ...dialogProps,
      message,
      open: true,
      'onEmit:close': (result: ModalDialogResult) => {
        render(null, container);
        container.remove();
        resolve(result);
      }
    }, icon ? { icon: () => h(icon) } : undefined);
    const context = appContext ?? getDefaultAppContext();
    if (context) {
      vnode.appContext = context;
    }
    render(vnode, container);
  });
}

/**
 * 情報を伝えるダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions, 'type'>} [options]
 * @returns {Promise<ModalDialogResult>} 閉じたボタン
 */
export function showInformationDialog(message: ModalDialogMessage | ModalDialogMessage[], options?: Omit<ShowModalDialogOptions, 'type'>): Promise<ModalDialogResult> {
  return showModalDialog(message, {
    ...options,
    type: 'info'
  });
}

/**
 * Yes / No を尋ねるダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions, 'type'>} [options]
 * @returns {Promise<ModalDialogResult>} 閉じたボタン
 */
export function showConfirmationDialog(message: ModalDialogMessage | ModalDialogMessage[], options?: Omit<ShowModalDialogOptions, 'type'>): Promise<ModalDialogResult> {
  return showModalDialog(message, {
    ...options,
    type: 'confirm'
  });
}

/**
 * 警告のダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions, 'type'>} [options]
 * @returns {Promise<ModalDialogResult>} 閉じたボタン
 */
export function showWarningDialog(message: ModalDialogMessage | ModalDialogMessage[], options?: Omit<ShowModalDialogOptions, 'type'>): Promise<ModalDialogResult> {
  return showModalDialog(message, {
    ...options,
    type: 'warn'
  });
}

/**
 * エラーのダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions, 'type'>} [options]
 * @returns {Promise<ModalDialogResult>} 閉じたボタン
 */
export function showErrorDialog(message: ModalDialogMessage | ModalDialogMessage[], options?: Omit<ShowModalDialogOptions, 'type'>): Promise<ModalDialogResult> {
  return showModalDialog(message, {
    ...options,
    type: 'error'
  });
}
