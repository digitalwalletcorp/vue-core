/** 表示する文字。言語切替に追従させる場合は、描画のたびに呼ばれる関数で渡す */
export type LabelText = string | (() => string);

/**
 * 文字列を返す関数かを判定する。object を含む型から関数を絞り込むために使う
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isLabelFunction = (value: unknown): value is () => string => typeof value === 'function';

/**
 * 文字列または文字列を返す関数から文字列を得る
 *
 * @param {LabelText} [label]
 * @returns {string} label が未指定なら空文字
 */
export const resolveLabel = (label: LabelText | undefined): string => {
  if (typeof label === 'function') {
    return label();
  }
  return label ?? '';
};
