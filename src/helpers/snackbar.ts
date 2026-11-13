import { getCurrentInstance, h, inject, render, shallowReactive, toValue } from 'vue';
import type { ClassValue, StyleValue } from 'vue';
import { getDefaultAppContext, vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { LabelText } from '@/helpers/label';
import SnackbarContainer from '@/internal/snackbar-container.vue';
import { formatTimestamp } from '@/internal/date';

/** snackbar を表示する画面上の位置 */
export type SnackbarPlacement = 'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end';

/** 同じ表示領域に並べる向き。overlap は同じ位置に重ねて新しいものを前面に出し、column は縦に積み、row は横に並べて端で折り返す */
export type SnackbarDirection = 'overlap' | 'column' | 'row';

/** 表示領域に並べる snackbar 1件分の内容 */
export interface SnackbarItem {
  id: number;
  message: LabelText;
  title?: LabelText;
  label?: LabelText;
  timestamp?: string;
  clearable: boolean;
  clearLabel: LabelText;
  class?: ClassValue;
  style?: StyleValue;
}

/** snackbar が閉じた理由。click はクリック、duration は表示時間の経過、clear は一括消去ボタンと closeAllSnackbars()、handle は SnackbarHandle の close() */
export type SnackbarCloseReason = 'click' | 'duration' | 'clear' | 'handle';

export interface ShowSnackbarOptions {
  /** 見出し。言語切替に追従させる場合は関数で渡す */
  title?: LabelText;
  /** 見出しの右側に出す短い文字。言語切替に追従させる場合は関数で渡す */
  label?: LabelText;
  /**
   * 右下に出す時刻のタイムゾーン(IANA名)。未指定か空文字なら UTC、false なら時刻を出さない。
   * useSnackbar() から呼ぶときは、未指定なら vueCoreOptionsKey の snackbar.timezone を使う
   */
  timezone?: string | false;
  /** 自動で閉じるまでの時間(ミリ秒)。未指定ならクリックするまで閉じない */
  duration?: number;
  /** 表示する位置 */
  placement?: SnackbarPlacement;
  /** 同じ表示領域に並べる向き。overlap は同じ位置に重ねて新しいものを前面に出し、column は縦に積み、row は横に並べて端で折り返す */
  direction?: SnackbarDirection;
  /** 同じ表示領域に一括消去ボタンを出す */
  clearable?: boolean;
  /** 一括消去ボタンの読み上げ名。言語切替に追従させる場合は関数で渡す */
  clearLabel?: LabelText;
  /** snackbar に付けるクラス */
  class?: ClassValue;
  /** snackbar に付けるスタイル */
  style?: StyleValue;
  /** snackbar が閉じたときに呼ぶ関数 */
  onClose?: (reason: SnackbarCloseReason) => void;
}

/** showSnackbar が返す、表示中の snackbar を閉じるためのハンドル */
export interface SnackbarHandle {
  /** snackbar を閉じる */
  close: () => void;
}

interface SnackbarEntry {
  timer?: ReturnType<typeof setTimeout>;
  onClose?: (reason: SnackbarCloseReason) => void;
}

/** まとめて閉じるときに1件ずつずらす間隔(ms) */
const CLEAR_INTERVAL = 50;

const containers = new Map<string, SnackbarItem[]>();
const entries = new Map<number, SnackbarEntry>();
let lastId = 0;

const removeItem = (items: SnackbarItem[], id: number, reason: SnackbarCloseReason): void => {
  const index = items.findIndex((item) => item.id === id);
  if (index < 0) {
    return;
  }
  items.splice(index, 1);
  const entry = entries.get(id);
  entries.delete(id);
  clearTimeout(entry?.timer);
  entry?.onClose?.(reason);
};

const clearItems = (items: SnackbarItem[]): void => {
  const ids = items.map((item) => item.id);
  for (let i = 0; i < ids.length; i++) {
    setTimeout(() => removeItem(items, ids[i], 'clear'), CLEAR_INTERVAL * i);
  }
};

/**
 * placement と direction の組み合わせごとの表示領域に並べる snackbar の一覧を返す。
 * 表示領域が無ければ body の末尾に作り、空になったら取り外す
 *
 * @param {SnackbarPlacement} placement
 * @param {SnackbarDirection} direction
 * @returns {SnackbarItem[]}
 */
const openContainer = (placement: SnackbarPlacement, direction: SnackbarDirection): SnackbarItem[] => {
  const key = `${placement} ${direction}`;
  const opened = containers.get(key);
  if (opened) {
    return opened;
  }
  const container = document.createElement('div');
  document.body.appendChild(container);
  const items = shallowReactive<SnackbarItem[]>([]);
  containers.set(key, items);

  const vnode = h(SnackbarContainer, {
    placement,
    direction,
    items,
    'onEmit:close': (id: number) => removeItem(items, id, 'click'),
    'onEmit:clear': () => clearItems(items),
    'onEmit:afterLeave': () => {
      if (items.length === 0 && containers.get(key) === items) {
        containers.delete(key);
        render(null, container);
        container.remove();
      }
    }
  });
  vnode.appContext = getDefaultAppContext() ?? null;
  render(vnode, container);
  return items;
};

/**
 * snackbar を表示する。
 * placement と direction の組み合わせが同じ snackbar は同じ表示領域に並び、新しいものが末尾(overlap では前面)に加わる。
 * クリックすると閉じる。ブラウザでのみ動作する
 *
 * 時刻は timezone で整形する。アプリ既定のタイムゾーンを使うには useSnackbar() から呼ぶ
 *
 * @param {LabelText} message 表示する文字列。言語切替に追従させる場合は関数で渡す
 * @param {ShowSnackbarOptions} [options]
 * @returns {SnackbarHandle}
 */
export function showSnackbar(message: LabelText, options?: ShowSnackbarOptions): SnackbarHandle {
  const {
    placement = 'bottom',
    direction = 'overlap',
    duration,
    clearable = false,
    clearLabel = 'Clear all',
    timezone,
    onClose,
    ...content
  } = options ?? {};
  // タイムゾーンが不正なら、表示領域を作る前に RangeError で止める
  const timestamp = timezone === false ? undefined : formatTimestamp(timezone ?? '');
  // 読み上げられるよう、表示領域が DOM に入ってから中身を加える
  const items = openContainer(placement, direction);
  lastId += 1;
  const id = lastId;
  items.push({
    ...content,
    id,
    message,
    timestamp,
    clearable,
    clearLabel
  });
  entries.set(id, {
    timer: duration ? setTimeout(() => removeItem(items, id, 'duration'), duration) : undefined,
    onClose
  });
  return {
    close: () => removeItem(items, id, 'handle')
  };
}

/**
 * 表示中の snackbar をすべて閉じる。表示領域ごとに、古い順に少しずつずらして閉じる
 */
export function closeAllSnackbars(): void {
  for (const items of containers.values()) {
    clearItems(items);
  }
}

/**
 * vueCoreOptionsKey の snackbar の設定を既定にして snackbar を表示する関数を返す。
 * 設定は表示するたびに読むため、ref や関数で渡した値の変化に追従する。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @returns {{ showSnackbar: typeof showSnackbar }}
 */
export function useSnackbar(): { showSnackbar: typeof showSnackbar } {
  if (!getCurrentInstance()) {
    throw new Error('useSnackbar() must be called inside setup().');
  }
  const appOptions = inject(vueCoreOptionsKey, undefined);
  return {
    showSnackbar: (message, options) => showSnackbar(message, {
      ...options,
      timezone: options?.timezone ?? toValue(appOptions?.snackbar?.timezone)
    })
  };
}
