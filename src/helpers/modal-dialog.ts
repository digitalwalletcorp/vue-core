import { h, render } from 'vue';
import type { AppContext, ClassValue, Component, StyleValue } from 'vue';
import ModalDialog from '@/modal-dialog.vue';
import type { LabelText } from '@/helpers/label';
import type { IconMessage } from '@/internal/message';
import { getDefaultAppContext } from '@/helpers/vue-core-options';

/**
 * モーダルダイアログに表示するメッセージ。IconMessage は行頭にアイコンを置いて表示する。
 * LabelCode と IconMessage 以外のオブジェクトは整形した JSON 風のテキストで表示する
 */
export type ModalDialogMessage = LabelText | IconMessage | object;

/** モーダルダイアログの種類 */
export type ModalDialogType = 'info' | 'confirm' | 'warn' | 'error';

/** モーダルダイアログに並べるボタンの種類 */
export type ModalDialogButton = 'ok' | 'yes' | 'no' | 'cancel';

/** モーダルダイアログを閉じたボタン。Esc で閉じたときは cancel */
export type ModalDialogResult = ModalDialogButton;

/** buttons を指定しないときに並べるボタン */
type DefaultModalDialogButton<T extends ModalDialogType> = T extends 'confirm' ? 'yes' | 'no' : 'ok';

/** モーダルダイアログに表示する画像。文字列は画像の URL */
export type ModalDialogImage = string | {
  /** 画像の URL */
  src: string;
  /** 代替テキスト */
  alt?: string;
  /** ホバーしたときに表示するツールチップ */
  title?: string;
};

/**
 * モーダルダイアログを開くときのオプション。
 * 型引数 T はダイアログの種類、B は並べるボタンを表し、どちらも type と buttons の指定から推論される。
 */
export interface ShowModalDialogOptions<T extends ModalDialogType = ModalDialogType, B extends ModalDialogButton = ModalDialogButton> {
  /** ダイアログの種類 */
  type?: T;
  /** 見出し */
  title?: LabelText;
  /** true の場合、見出しとメッセージを HTML として表示する */
  html?: boolean;
  /** メッセージの下に並べる画像 */
  image?: ModalDialogImage | ModalDialogImage[];
  /** 種類ごとのアイコンに代えて表示するコンポーネント */
  icon?: Component;
  /** 左から順に並べるボタン。未指定なら confirm は Yes と No、それ以外は OK */
  buttons?: B[];
  /** OK ボタンの文字 */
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
 * @param {ShowModalDialogOptions<T, B>} [options]
 * @returns {Promise<B | 'cancel'>} 閉じたボタン
 */
export function showModalDialog<T extends ModalDialogType = 'info', B extends ModalDialogButton = DefaultModalDialogButton<T>>(
  message: ModalDialogMessage | ModalDialogMessage[],
  options?: ShowModalDialogOptions<T, B>
): Promise<B | 'cancel'> {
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
        // ダイアログが返すのは、並べたボタンか Esc の cancel だけである
        resolve(result as B | 'cancel');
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
 * @param {Omit<ShowModalDialogOptions<'info', B>, 'type'>} [options]
 * @returns {Promise<B | 'cancel'>} 閉じたボタン
 */
export function showInformationDialog<B extends ModalDialogButton = 'ok'>(
  message: ModalDialogMessage | ModalDialogMessage[],
  options?: Omit<ShowModalDialogOptions<'info', B>, 'type'>
): Promise<B | 'cancel'> {
  return showModalDialog<'info', B>(message, {
    ...options,
    type: 'info'
  });
}

/**
 * Yes / No を尋ねるダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions<'confirm', B>, 'type'>} [options]
 * @returns {Promise<B | 'cancel'>} 閉じたボタン
 */
export function showConfirmationDialog<B extends ModalDialogButton = 'yes' | 'no'>(
  message: ModalDialogMessage | ModalDialogMessage[],
  options?: Omit<ShowModalDialogOptions<'confirm', B>, 'type'>
): Promise<B | 'cancel'> {
  return showModalDialog<'confirm', B>(message, {
    ...options,
    type: 'confirm'
  });
}

/**
 * 警告のダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions<'warn', B>, 'type'>} [options]
 * @returns {Promise<B | 'cancel'>} 閉じたボタン
 */
export function showWarningDialog<B extends ModalDialogButton = 'ok'>(
  message: ModalDialogMessage | ModalDialogMessage[],
  options?: Omit<ShowModalDialogOptions<'warn', B>, 'type'>
): Promise<B | 'cancel'> {
  return showModalDialog<'warn', B>(message, {
    ...options,
    type: 'warn'
  });
}

/**
 * エラーのダイアログを開く
 *
 * @param {ModalDialogMessage | ModalDialogMessage[]} message 表示するメッセージ
 * @param {Omit<ShowModalDialogOptions<'error', B>, 'type'>} [options]
 * @returns {Promise<B | 'cancel'>} 閉じたボタン
 */
export function showErrorDialog<B extends ModalDialogButton = 'ok'>(
  message: ModalDialogMessage | ModalDialogMessage[],
  options?: Omit<ShowModalDialogOptions<'error', B>, 'type'>
): Promise<B | 'cancel'> {
  return showModalDialog<'error', B>(message, {
    ...options,
    type: 'error'
  });
}
