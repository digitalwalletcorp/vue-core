/** 列の値の型。ソートの比較方法を決める */
export type DataTableValueType = 'boolean' | 'string' | 'number' | 'object';

/** ソートの方式。page は表示中の行を並べ替えて表示し、remote はソート条件を通知するだけで利用側が再取得する */
export type DataTableSortMode = 'page' | 'remote';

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
  /** 列名。未指定なら DataTableHeader.label。言語切替に追従させる場合は関数で渡す */
  label?: string | (() => string);
  /** 値の整形。指定したときは key を使わない */
  format?: (row: T) => unknown;
}

/**
 * ヘッダの定義
 */
export interface DataTableHeader<T = unknown> {
  /** 列を識別するキー。ソートで値を取り出すキーにもなる */
  id: string;
  /** 見出し。言語切替に追従させる場合は関数で渡す */
  label: string | (() => string);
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
  /** th の rowspan */
  rowspan?: string | number;
  /** th の colspan */
  colspan?: string | number;
  /** th の title 属性 */
  title?: string;
  /** CSV の出力定義。true なら id の値を label の列名で出力する。未指定なら出力しない */
  csv?: boolean | DataTableCsvColumn<T>[];
}

/**
 * 表示する文言。言語切替に追従させる場合は関数で渡す
 */
export interface DataTableLabels {
  /** 総件数の見出し */
  totalCount?: string | (() => string);
  /** 総件数の後ろに付ける単位 */
  totalUnit?: string | (() => string);
  /** 1ページあたりの表示件数の見出し */
  limit?: string | (() => string);
  /** データが無いときの表示 */
  noData?: string | (() => string);
  /** ページ番号の選択の見出し。showPageSelect のときに表示する */
  pageNumber?: string | (() => string);
  /** ページダウンロードボタンの title */
  downloadPage?: string | (() => string);
  /** 全件ダウンロードボタンの title */
  downloadAll?: string | (() => string);
  /** 先頭ページへ移動するボタンの読み上げ名 */
  firstPage?: string | (() => string);
  /** 前のページへ移動するボタンの読み上げ名 */
  previousPage?: string | (() => string);
  /** 前のページ番号の組へ移動するボタンの読み上げ名 */
  previousPages?: string | (() => string);
  /** 次のページ番号の組へ移動するボタンの読み上げ名 */
  nextPages?: string | (() => string);
  /** 次のページへ移動するボタンの読み上げ名 */
  nextPage?: string | (() => string);
  /** 末尾ページへ移動するボタンの読み上げ名 */
  lastPage?: string | (() => string);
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
