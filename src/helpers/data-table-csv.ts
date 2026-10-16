import { getValueByPath, resolveLabel } from '@/internal/data-table-value';
import type { DataTableCsvColumn, DataTableHeader } from '@/types/data-table';

/** 行番号を出力するキー */
const INDEX_KEY = '$index';

/**
 * ヘッダから CSV に出力する列の定義を取り出す。csv を持たないヘッダと disabled の列は含めない
 */
const toCsvColumns = <T>(headers: DataTableHeader<T>[]): { header: DataTableHeader<T>; column: DataTableCsvColumn<T> }[] => {
  const columns: { header: DataTableHeader<T>; column: DataTableCsvColumn<T> }[] = [];
  for (const header of headers) {
    if (header.csv === true) {
      columns.push({ header, column: {} });
    } else if (Array.isArray(header.csv)) {
      for (const column of header.csv) {
        if (!column.disabled) {
          columns.push({ header, column });
        }
      }
    }
  }
  return columns;
};

/**
 * ヘッダの csv の定義から CSV の列名を作る
 *
 * @param {DataTableHeader<T>[]} headers
 * @returns {string[]} 列名
 */
export const headersToCsvColumns = <T>(headers: DataTableHeader<T>[]): string[] => {
  return toCsvColumns(headers).map(({ header, column }) => resolveLabel(column.label ?? header.label));
};

/**
 * ヘッダの csv の定義に従って行から CSV の列の値を取り出す
 *
 * @param {DataTableHeader<T>[]} headers
 * @param {T} row
 * @param {number} [rowNumber] key が '$index' の列に出力する行番号
 * @returns {unknown[]} 列の値。文字列化はしない
 */
export const rowToCsvColumns = <T>(headers: DataTableHeader<T>[], row: T, rowNumber?: number): unknown[] => {
  return toCsvColumns(headers).map(({ header, column }) => {
    if (column.format) {
      return column.format(row);
    }
    const key = column.key ?? header.id;
    if (key === INDEX_KEY) {
      return rowNumber;
    }
    return getValueByPath(row, key);
  });
};
