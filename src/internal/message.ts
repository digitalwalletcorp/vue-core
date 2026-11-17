import { isLabelCode, isLabelFunction } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import { isPresetIcon } from '@/internal/preset-icon';
import type { PresetIcon, PresetIconVariant } from '@/internal/preset-icon';

/** メッセージの1行。行頭に名前で選んだアイコンを置き、文言を並べる */
export interface IconMessage {
  /** 行頭のアイコン */
  icon: PresetIcon;
  /** 文言。数値と真偽値は文字列にして表示する */
  label: LabelText | number | boolean;
  /** diamond・circle・square の大きさ。デフォルト 'small' */
  iconVariant?: PresetIconVariant;
  /** diamond・circle・square の色。未指定なら diamond は #1a44b6、circle は #e78b2f、square は #d13a2b */
  iconColor?: string;
  /** 文言が複数行になったときのアイコンの縦位置。top: 1行目、middle: 全体の中央、bottom: 最終行 デフォルト 'middle' */
  iconAlign?: 'top' | 'middle' | 'bottom';
}

/** 文言を文字列に解決した IconMessage。icon は名前で選べないものなら undefined にする */
export type ResolvedIconMessage = Omit<IconMessage, 'icon' | 'label'> & {
  icon: PresetIcon | undefined;
  label: string;
};

/** IconMessage の形をしたオブジェクト。値が IconMessage の型に合っているとは限らない */
type IconMessageLike = Record<string, unknown> & {
  icon: unknown;
  label: unknown;
};

/** IconMessage が持つ項目。これ以外の項目を持つオブジェクトは IconMessage として扱わない */
const ICON_MESSAGE_KEYS = new Set(['icon', 'label', 'iconVariant', 'iconColor', 'iconAlign']);

/** オブジェクト・配列を表す JSON 文字列か判定するためのパターン */
const JSON_LIKE_PATTERN = /^\s*[[{]/;

/** axios が投げるエラーのうち、表示に使う項目 */
interface AxiosErrorLike {
  message: string;
  config?: {
    method?: string;
    url?: string;
  };
  response?: {
    status?: number;
  };
}

/**
 * axios が投げるエラーかを判定する
 *
 * @param {object} value
 * @returns {boolean}
 */
const isAxiosError = (value: object): value is AxiosErrorLike => {
  const { isAxiosError: flag, name } = value as Record<string, unknown>;
  return flag === true || name === 'AxiosError';
};

/**
 * axios が投げるエラーを、リクエストの内容が分かる1行のテキストにする
 *
 * @param {AxiosErrorLike} error
 * @returns {string} [メソッド] URL [ステータス] メッセージ。値の無い項目は省く
 */
const formatAxiosError = (error: AxiosErrorLike): string => {
  const parts = [
    error.config?.method == null ? undefined : `[${error.config.method}]`,
    error.config?.url,
    error.response?.status == null ? undefined : `[${error.response.status}]`,
    error.message
  ];
  return parts.filter((part) => part != null && part !== '').join(' ');
};

/**
 * IconMessage の形をしているか判定する。icon と label を持ち、IconMessage にない項目を持たないもの。
 * 値の打ち間違いで JSON 風のテキストにならないよう、値の中身は問わない
 *
 * @param {unknown} value
 * @returns {boolean}
 */
const isIconMessageLike = (value: unknown): value is IconMessageLike => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.hasOwn(value, 'icon') && Object.hasOwn(value, 'label') && Object.keys(value).every((key) => ICON_MESSAGE_KEYS.has(key));
};

/**
 * toMessageContent で文言を解決した IconMessage か判定する
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isResolvedIconMessage = (value: unknown): value is ResolvedIconMessage => isIconMessageLike(value) && typeof value.label === 'string';

/**
 * IconMessage の文言と icon を表示できる値にする。
 * 文言は LabelText なら解決し、それ以外は文字列にする(null・undefined は空文字)。icon は名前で選べないものなら undefined にする
 *
 * @param {IconMessageLike} message
 * @param {(label: LabelText) => string} resolveLabel LabelText を文字列にする関数
 * @returns {ResolvedIconMessage}
 */
const resolveIconMessage = (message: IconMessageLike, resolveLabel: (label: LabelText) => string): ResolvedIconMessage => {
  const { icon, label } = message;
  const isLabel = typeof label === 'string' || isLabelFunction(label) || isLabelCode(label);
  return {
    ...message,
    icon: isPresetIcon(icon) ? icon : undefined,
    label: isLabel ? resolveLabel(label) : String(label ?? '')
  };
};

/**
 * ダイアログやウィンドウに渡されたメッセージを、表示する文字列かオブジェクトにする。
 * LabelText は文字列に解決し、IconMessage の形をしたものは文言を文字列に解決し、axios が投げるエラーは1行のテキストにする。それ以外のオブジェクトはそのまま返す
 *
 * @param {LabelText | object} message
 * @param {(label: LabelText) => string} resolveLabel LabelText を文字列にする関数
 * @returns {string | ResolvedIconMessage | object}
 */
export function toMessageContent(message: LabelText | object, resolveLabel: (label: LabelText) => string): string | ResolvedIconMessage | object {
  if (typeof message === 'string' || isLabelFunction(message) || isLabelCode(message)) {
    return resolveLabel(message);
  }
  if (isIconMessageLike(message)) {
    return resolveIconMessage(message, resolveLabel);
  }
  return isAxiosError(message) ? formatAxiosError(message) : message;
}

/**
 * 文字列またはオブジェクトを、ダイアログやウィンドウに表示するテキストにする
 * toMessageContent で文言を解決した IconMessage は、その文言にする
 * それ以外のオブジェクトは 2 スペースで字下げした JSON 風のテキストにする。読みやすさを優先し、JSON として元に戻せる形にはしない
 * ・JSON 文字列を値に持つ項目は、オブジェクトとして展開する
 * ・文字列の値はエスケープせず、改行や引用符もそのまま出す
 * ・Error は name と message、bigint は文字列、循環参照は "[Circular]" にし、undefined と関数の項目は省く
 *
 * @param {string | object} message
 * @returns {string}
 */
export function toMessageText(message: string | object): string {
  if (typeof message === 'string') {
    return message;
  }
  if (isResolvedIconMessage(message)) {
    return message.label;
  }
  if (message instanceof Error) {
    return String(message);
  }
  return formatValue(message, 0, '', []) ?? String(message);
}

/**
 * オブジェクトまたは配列を表す JSON 文字列ならパースした値を、それ以外なら undefined を返す
 *
 * @param {string} value
 * @returns {unknown}
 */
function parseJsonLike(value: string): unknown {
  if (!JSON_LIKE_PATTERN.test(value)) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 値を表示用のテキストにする。JSON に出力しない値(undefined・関数・symbol)は undefined を返す
 *
 * @param {unknown} value
 * @param {number} depth ルートを 0 とするネストの深さ
 * @param {string} key 親オブジェクトでのキー。toJSON に渡す
 * @param {object[]} ancestors 処理中の親オブジェクト。循環参照の検出に使う
 * @returns {string | undefined}
 */
function formatValue(value: unknown, depth: number, key: string, ancestors: object[]): string | undefined {
  switch (typeof value) {
    case 'string': {
      const parsed = parseJsonLike(value);
      return parsed === undefined ? `"${value}"` : formatValue(parsed, depth, key, ancestors);
    }
    case 'number':
    case 'boolean':
      return String(value);
    case 'bigint':
      return `"${value.toString()}"`;
    case 'object': {
      if (value === null) {
        return 'null';
      }
      if (value instanceof Error) {
        return `"${String(value)}"`;
      }
      const { toJSON } = value as { toJSON?: (key: string) => unknown };
      if (typeof toJSON === 'function') {
        return formatValue(toJSON.call(value, key), depth, key, ancestors);
      }
      if (ancestors.includes(value)) {
        return '"[Circular]"';
      }
      ancestors.push(value);
      try {
        return formatContainer(value, depth, ancestors);
      } finally {
        ancestors.pop();
      }
    }
    default:
      return undefined;
  }
}

/**
 * オブジェクトまたは配列の要素を整形して括弧で囲む
 *
 * @param {object} value
 * @param {number} depth
 * @param {object[]} ancestors
 * @returns {string}
 */
function formatContainer(value: object, depth: number, ancestors: object[]): string {
  const isArray = Array.isArray(value);
  const entries: string[] = [];
  if (isArray) {
    for (let i = 0; i < value.length; i++) {
      entries.push(formatValue(value[i], depth + 1, String(i), ancestors) ?? 'null');
    }
  } else {
    for (const [key, item] of Object.entries(value)) {
      const formatted = formatValue(item, depth + 1, key, ancestors);
      if (formatted !== undefined) {
        entries.push(`"${key}": ${formatted}`);
      }
    }
  }
  const [open, close] = isArray ? ['[', ']'] : ['{', '}'];
  if (entries.length === 0) {
    return `${open}${close}`;
  }
  const indent = '  '.repeat(depth + 1);
  const closeIndent = '  '.repeat(depth);
  return `${open}\n${indent}${entries.join(`,\n${indent}`)}\n${closeIndent}${close}`;
}
