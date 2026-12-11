import { getCurrentInstance, inject, toValue } from 'vue';
import type { Props } from '@/data-table.vue';
import { saveFile } from '@/helpers/file';
import { resolveLabel, resolveLibraryText } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import { showConfirmationDialog } from '@/helpers/modal-dialog';
import { showSnackbar } from '@/helpers/snackbar';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';

/** 列の値の型。ソートの比較方法を決める */
export type DataTableValueType = 'boolean' | 'string' | 'number' | 'object';

/** ソートの方式。page は表示中の行を並べ替えて表示し、remote はソート条件を通知するだけで利用側が再取得する */
export type DataTableSortMode = 'page' | 'remote';

/** 列幅の決め方。auto は内容に合わせて伸縮し、fixed はヘッダに指定した幅で決まる */
export type DataTableLayout = 'auto' | 'fixed';

/** コントロール(ページネーション・総件数・表示件数・ダウンロードボタン)を出す位置 */
export type DataTableControlsPlacement = 'both' | 'top' | 'bottom' | 'none';

/**
 * CSV に出力する列の定義
 */
export interface DataTableCsvColumn<T = unknown> {
  /** true なら出力しない */
  disabled?: boolean;
  /** 値を取り出すキー。ドット区切りで入れ子を辿る。未指定なら DataTableHeader.id。'$index' は行番号 */
  key?: string;
  /** 列名。未指定なら DataTableHeader.label */
  label?: LabelText;
  /** 値の整形。指定したときは key を使わない */
  format?: (row: T) => unknown;
}

/**
 * ヘッダの定義
 */
export interface DataTableHeader<T = unknown> {
  /** 列を識別するキー。ソートで値を取り出すキーにもなる */
  id: string;
  /** 見出し */
  label: LabelText;
  /** true なら label を HTML として描画する */
  html?: boolean;
  /** ソートで値を取り出すキー。id と違うキーで並べるときに指定する。ドット区切りで入れ子を辿る */
  sortKey?: string;
  /** 値の型。ソートの比較方法を決める。未指定なら string */
  type?: DataTableValueType;
  /** 行同士を比較する関数。指定したときは sortKey と type を使わない。昇順の並びで a が前なら負の数を返す */
  compare?: (a: T, b: T) => number;
  /** 列の幅。数値は px */
  width?: string | number;
  /** 列の最小幅。数値は px */
  minWidth?: string | number;
  /** 列の最大幅。数値は px */
  maxWidth?: string | number;
  /** ヘッダの文字を折り返さないか。未指定なら tableLayout が auto のとき折り返さず、fixed のとき折り返す */
  nowrap?: boolean;
  /** th の rowspan */
  rowspan?: string | number;
  /** th の colspan */
  colspan?: string | number;
  /** th の title 属性 */
  title?: LabelText;
  /** CSV の出力定義。true なら id の値を label の列名で出力する。未指定なら出力しない */
  csv?: boolean | DataTableCsvColumn<T>[];
  /**
   * この見出しの下にまとめる列。指定すると見出しを2段で表示し、この見出しは列をまとめる見出しになる。
   * まとめる見出しで使う項目は id・label・html・title・width・nowrap で、それ以外は children の列に指定する。
   * width は、children のどの列にも width が無いときに、列の数で等分して使う
   */
  children?: DataTableChildHeader<T>[];
}

/**
 * まとめる見出しの下に並べる列。id はテーブルの中で重複させない
 */
export type DataTableChildHeader<T = unknown> = Omit<DataTableHeader<T>, 'children'>;

/**
 * ヘッダを列の並びにして返す。children を持つヘッダは、children の列に置き換える
 *
 * @param {DataTableHeader<T>[]} headers
 * @returns {DataTableHeader<T>[]}
 */
export const toDataTableColumns = <T>(headers: DataTableHeader<T>[]): DataTableHeader<T>[] => {
  const columns: DataTableHeader<T>[] = [];
  for (const header of headers) {
    if (header.children?.length) {
      columns.push(...header.children);
    } else {
      columns.push(header);
    }
  }
  return columns;
};

/**
 * 表示する文言。未指定の項目は、アプリの翻訳、英語の既定の順に採る
 */
export interface DataTableLabels {
  /** 総件数の見出し */
  totalCount?: LabelText;
  /** 総件数の後ろに付ける単位 */
  totalUnit?: LabelText;
  /** 1ページあたりの表示件数の見出し */
  limit?: LabelText;
  /** データが無いときの表示 */
  noData?: LabelText;
  /** ページ番号の選択の見出し。showPageSelect のときに表示する */
  pageNumber?: LabelText;
  /** ページダウンロードボタンの title */
  downloadPage?: LabelText;
  /** 全件ダウンロードボタンの title */
  downloadAll?: LabelText;
  /** 先頭ページへ移動するボタンの読み上げ名 */
  firstPage?: LabelText;
  /** 前のページへ移動するボタンの読み上げ名 */
  previousPage?: LabelText;
  /** 前のページ番号の組へ移動するボタンの読み上げ名 */
  previousPages?: LabelText;
  /** 次のページ番号の組へ移動するボタンの読み上げ名 */
  nextPages?: LabelText;
  /** 次のページへ移動するボタンの読み上げ名 */
  nextPage?: LabelText;
  /** 末尾ページへ移動するボタンの読み上げ名 */
  lastPage?: LabelText;
}

/** 関数を評価した後の文言 */
export type DataTableResolvedLabels = Record<keyof DataTableLabels, string>;

/**
 * ソートの状態
 */
export interface DataTableSortContext {
  /** ソートしているヘッダの id。ソートしていなければ空文字 */
  sortKey: string;
  /** 降順なら true */
  descending: boolean;
}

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

/** 行番号を出力するキー */
const INDEX_KEY = '$index';

/**
 * ヘッダから CSV に出力する列の定義を取り出す。csv を持たないヘッダと disabled の列は含めない
 */
const toCsvColumns = <T>(headers: DataTableHeader<T>[]): { header: DataTableHeader<T>; column: DataTableCsvColumn<T> }[] => {
  const columns: { header: DataTableHeader<T>; column: DataTableCsvColumn<T> }[] = [];
  for (const header of toDataTableColumns(headers)) {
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

/** 行の取り出し元。配列・Promise・それらを返す関数のどれでもよい */
export type DataTableRowsSource<T> = T[] | Promise<T[]> | (() => T[] | Promise<T[]>);

/** CSV ファイルの文字コード。どちらも BOM を付ける */
export type DataTableCsvEncoding = 'utf-16' | 'utf-8';

/** CSV にする行の取り出し元になる DataTable の props。DataTable に渡しているオブジェクトをそのまま渡せる */
export type DataTableCsvSource<T = unknown> = Required<Pick<Props<T>, 'headers'>> & Pick<Props<T>, 'current' | 'limit'>;

/**
 * CSV の文字列化とファイルの設定
 */
export interface DataTableCsvOptions {
  /** 列の区切り。未指定ならタブ */
  delimiter?: string;
  /** ファイルの文字コード。未指定なら utf-16 */
  encoding?: DataTableCsvEncoding;
  /** 各セルの値を出力前に変換する関数(翻訳など)。未指定なら変換しない */
  formatValue?: (value: unknown) => unknown;
}

/**
 * 全件ダウンロードの設定
 */
export interface DownloadDataTableAllOptions extends DataTableCsvOptions {
  /**
   * 取得前に確認ダイアログを出すか。true なら confirmMessage の文言で、文字列ならその文言で確認する。
   * 関数なら呼んだ結果で決める。未指定なら確認しない
   */
  confirm?: boolean | string | (() => boolean | string);
  /** confirm が true のときの確認ダイアログの文言。未指定ならアプリの翻訳、英語の既定の順に採る */
  confirmMessage?: LabelText;
  /** 取得中に出す snackbar の文言。false なら出さない。未指定ならアプリの翻訳、英語の既定の順に採る */
  progress?: LabelText | false;
  /** 取得中に出す snackbar の時刻のタイムゾーン(IANA名)。未指定か空文字なら UTC、false なら時刻を出さない */
  timezone?: string | false;
}

const DEFAULT_DELIMITER = '\t';
/** 取得中の snackbar を出しておく時間(ミリ秒) */
const PROGRESS_DURATION = 10000;

/**
 * セルの値を CSV の1項目にする。区切り・引用符・改行を含む値は引用符で囲み、中の引用符は二重にする
 */
const toCsvCell = (value: unknown, delimiter: string): string => {
  const text = value == null ? '' : String(value);
  if (text.includes(delimiter) || text.includes('"') || /[\r\n]/.test(text)) {
    return `"${text.split('"').join('""')}"`;
  }
  return text;
};

/**
 * CSV の文字列を BOM 付きの Blob にする。
 * 文字列で BOM を渡すと Blob が UTF-8 で符号化するため、utf-16 は文字コードの並びをそのまま渡す
 */
const toCsvBlob = (csv: string, encoding: DataTableCsvEncoding): Blob => {
  const text = `\ufeff${csv}`;
  if (encoding === 'utf-8') {
    return new Blob([text], { type: 'text/csv;charset=utf-8' });
  }
  const codes = new Uint16Array(text.length);
  for (let i = 0; i < text.length; i++) {
    codes[i] = text.charCodeAt(i);
  }
  return new Blob([codes], { type: 'text/csv;charset=utf-16' });
};

/**
 * 行を CSV の文字列にする。
 * 1行目は列名で、行番号は (current - 1) * limit + 1 から振る。current と limit を省略すると 1 から振る。
 * 行は CRLF で区切る
 *
 * @param {T[]} rows
 * @param {DataTableCsvSource<T>} table 列の定義と表示中のページ。DataTable に渡しているオブジェクトをそのまま渡せる
 * @param {DataTableCsvOptions} [options]
 * @returns {string}
 */
export const dataTableToCsv = <T>(rows: T[], table: DataTableCsvSource<T>, options?: DataTableCsvOptions): string => {
  const delimiter = options?.delimiter ?? DEFAULT_DELIMITER;
  if (!delimiter || /["\r\n]/.test(delimiter)) {
    throw new RangeError('delimiter must not be empty, a double quote or a line break');
  }
  const formatValue = options?.formatValue ?? ((value: unknown): unknown => value);
  const offset = ((table.current ?? 1) - 1) * (table.limit ?? 0);
  const lines: unknown[][] = [headersToCsvColumns(table.headers)];
  for (const [index, row] of rows.entries()) {
    lines.push(rowToCsvColumns(table.headers, row, offset + index + 1).map(formatValue));
  }
  return lines.map((cells) => `${cells.map((cell) => toCsvCell(cell, delimiter)).join(delimiter)}\r\n`).join('');
};

/**
 * 表示中のページの行を CSV にしてファイルに保存する
 *
 * @param {string} filename 保存するファイル名
 * @param {T[]} rows 表示中のページの行
 * @param {DataTableCsvSource<T>} table 列の定義と表示中のページ。DataTable に渡しているオブジェクトをそのまま渡せる
 * @param {DataTableCsvOptions} [options]
 * @returns {Promise<void>}
 */
export const downloadDataTablePage = <T>(filename: string, rows: T[], table: DataTableCsvSource<T>, options?: DataTableCsvOptions): Promise<void> => {
  return saveFile(filename, toCsvBlob(dataTableToCsv(rows, table, options), options?.encoding ?? 'utf-16'));
};

/**
 * 全件の行を取り出して CSV にしてファイルに保存する。行番号は 1 から振る。
 * confirm で確認ダイアログを出し、yes 以外なら何もしない。取得中は snackbar を出す
 *
 * @param {string} filename 保存するファイル名
 * @param {DataTableRowsSource<T>} rows 全件の行。配列・Promise・それらを返す関数のどれでもよい
 * @param {Pick<DataTableCsvSource<T>, 'headers'>} table 列の定義。DataTable に渡しているオブジェクトをそのまま渡せる
 * @param {DownloadDataTableAllOptions} [options]
 * @returns {Promise<void>}
 */
export const downloadDataTableAll = async <T>(filename: string, rows: DataTableRowsSource<T>, table: Pick<DataTableCsvSource<T>, 'headers'>, options?: DownloadDataTableAllOptions): Promise<void> => {
  const confirm = typeof options?.confirm === 'function' ? options.confirm() : options?.confirm;
  if (confirm) {
    const message = typeof confirm === 'string' ? confirm : () => resolveLibraryText('dwui.data-table.confirm-download-all', options?.confirmMessage);
    if (await showConfirmationDialog(message) !== 'yes') {
      return;
    }
  }
  if (options?.progress !== false) {
    const progress = options?.progress;
    showSnackbar(() => resolveLibraryText('dwui.data-table.downloading-all', progress), {
      title: () => resolveLibraryText('dwui.data-table.download'),
      timezone: options?.timezone,
      duration: PROGRESS_DURATION
    });
  }
  const list = await (typeof rows === 'function' ? rows() : rows);
  await downloadDataTablePage(filename, list, { headers: table.headers }, options);
};

/**
 * vueCoreOptionsKey の csv と snackbar.timezone を既定にして CSV をダウンロードする関数を返す。
 * 設定は呼ぶたびに読むため、ref や関数で渡したタイムゾーンの変化に追従する。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @returns {{ downloadDataTablePage: typeof downloadDataTablePage; downloadDataTableAll: typeof downloadDataTableAll }}
 */
export function useDataTableDownload(): { downloadDataTablePage: typeof downloadDataTablePage; downloadDataTableAll: typeof downloadDataTableAll } {
  if (!getCurrentInstance()) {
    throw new Error('useDataTableDownload() must be called inside setup().');
  }
  const appOptions = inject(vueCoreOptionsKey, undefined);
  return {
    downloadDataTablePage: (filename, rows, table, options) => downloadDataTablePage(filename, rows, table, {
      ...appOptions?.csv,
      ...options
    }),
    downloadDataTableAll: (filename, rows, table, options) => downloadDataTableAll(filename, rows, table, {
      timezone: toValue(appOptions?.snackbar?.timezone),
      ...appOptions?.csv,
      ...options
    })
  };
}
