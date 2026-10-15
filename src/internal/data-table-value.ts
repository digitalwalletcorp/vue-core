import type { DataTableValueType } from '@/types/data-table';

/**
 * ドット区切りのパスで入れ子の値を取り出す。途中が null なら undefined
 *
 * @param {unknown} obj
 * @param {string} path 'a.b.c' の形。'a[0].b' は 'a.0.b' と同じ
 * @returns {unknown}
 */
export const getValueByPath = (obj: unknown, path: string): unknown => {
  let value: unknown = obj;
  for (const key of path.replace(/\[(\w+)\]/g, '.$1').split('.')) {
    if (value == null) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[key];
  }
  return value;
};

/**
 * 文字列または文字列を返す関数から文字列を得る
 *
 * @param {string | (() => string)} label
 * @returns {string}
 */
export const resolveLabel = (label: string | (() => string) | undefined): string => {
  if (typeof label === 'function') {
    return label();
  }
  return label ?? '';
};

const toBoolean = (value: unknown): boolean => {
  return value === true || value === 'true' || value === '1' || value === 'on' || value === 1;
};

/**
 * カンマ付きの文字列も数値として扱うため、符号・数字・小数点だけを残して数値化する
 */
const toNumber = (value: unknown): number => {
  if (typeof value === 'number') {
    return value;
  }
  return Number(String(value).replace(/[^+\-\d.]/g, ''));
};

/**
 * 型に応じて2つの値を比較する。null / undefined は最小として扱う
 *
 * @param {unknown} a
 * @param {unknown} b
 * @param {DataTableValueType} type
 * @returns {number} a が前なら負の数、後ろなら正の数、等しければ 0
 */
export const compareValues = (a: unknown, b: unknown, type: DataTableValueType): number => {
  if (a == null && b == null) {
    return 0;
  }
  if (a == null) {
    return -1;
  }
  if (b == null) {
    return 1;
  }
  if (a === b) {
    return 0;
  }
  switch (type) {
    case 'boolean':
      return (toBoolean(a) ? 1 : 0) - (toBoolean(b) ? 1 : 0);
    case 'number': {
      const numA = toNumber(a);
      const numB = toNumber(b);
      if (Number.isNaN(numA) || Number.isNaN(numB)) {
        return (Number.isNaN(numA) ? 0 : 1) - (Number.isNaN(numB) ? 0 : 1);
      }
      return numA - numB;
    }
    case 'object':
      return stringifyValue(a).localeCompare(stringifyValue(b));
    default:
      return String(a).localeCompare(String(b));
  }
};

/**
 * 行の同一性の判定に使う文字列にする。bigint は文字列にし、循環参照は空文字にする
 *
 * @param {unknown} value
 * @returns {string}
 */
export const stringifyValue = (value: unknown): string => {
  try {
    return JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v) ?? '';
  } catch {
    return '';
  }
};
