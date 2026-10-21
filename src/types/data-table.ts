import type { ClassValue, StyleValue } from 'vue';

/** 列の値の型。ソートの比較方法を決める */
export type DataTableValueType = 'boolean' | 'string' | 'number' | 'object';

/** ソートの方式。page は表示中の行を並べ替えて返し、remote はソート条件を通知するだけで利用側が再取得する */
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
 * DataTable の props
 */
export interface DataTableProps<T = unknown> {
  /** 表示している行のデータ。スロットで描画する行と同じ順に並んでいること */
  dataList: T[];
  /** ヘッダ。id は一意であること */
  headers: DataTableHeader<T>[];
  /** 読み込み中。true の間は行を描画せず読み込み中の表示を出す */
  loading?: boolean;
  /** 総件数。未指定なら dataList の件数 */
  totalCount?: number;
  /** 現在ページ(1起点) */
  current?: number;
  /** 1ページあたりの表示件数 */
  limit?: number;
  /** 1ページあたりの表示件数の上限 */
  maxLimit?: number;
  /** ページネーションに並べるページ番号の最大数 */
  maxPagination?: number;
  /** 行をクリックで選択できるか */
  selectable?: boolean;
  /** コントロールを出す位置 */
  controls?: DataTableControlsPlacement;
  /** ページネーションを出す位置。controls が無い側には出ない */
  pagination?: DataTableControlsPlacement;
  /** ページダウンロードボタンを表示するか */
  showDownloadPage?: boolean;
  /** 全件ダウンロードボタンを表示するか */
  showDownloadAll?: boolean;
  /** 総件数を表示するか */
  showTotal?: boolean;
  /** 1ページあたりの表示件数の入力を表示するか */
  showLimit?: boolean;
  /** ページネーションにページ番号の選択を表示するか */
  showPageSelect?: boolean;
  /** dataList が空のときにデータが無い旨の行を表示するか */
  showNoData?: boolean;
  /** ヘッダの境界のドラッグで列幅を変えられるか */
  resizable?: boolean;
  /** ヘッダのクリックでソートできるか */
  sortable?: boolean;
  /** ソートの方式。未指定なら remote */
  sortMode?: DataTableSortMode;
  /** テーブルをスクロールする領域に付ける class */
  contentClass?: ClassValue;
  /** テーブルをスクロールする領域に付ける style */
  contentStyle?: StyleValue;
  /** table に付ける class */
  tableClass?: ClassValue;
  /** table に付ける style */
  tableStyle?: StyleValue;
  /** 表示する文言。未指定の項目は英語 */
  labels?: DataTableLabels;
  /** 総件数の整形。未指定なら en-US の桁区切り。SSR とクライアントで同じ文字列を返すこと */
  formatTotalCount?: (count: number) => string;
}

/**
 * DataTable が発行するイベント
 */
export interface DataTableEmits<T = unknown> {
  /** 選択が変わった。クリックでの選択・解除、カーソルキーでの移動、読み込み完了時の解除で発行する。解除は undefined と -1 */
  (e: 'emit:selectRow', value: T | undefined, index: number): void;
  /** ソートの条件が変わった。sortMode に関わらず発行する */
  (e: 'emit:changeSort', context: DataTableSortContext): void;
  /** sortMode が page のとき、表示中の行を並べ替えた配列を発行する */
  (e: 'emit:sortData', dataList: T[]): void;
  (e: 'emit:updateHeader', headers: DataTableHeader<T>[]): void;
  (e: 'emit:dblclickRow', value: T, index: number): void;
  (e: 'emit:changeLimit', limit: number): void;
  (e: 'emit:changePage', page: number): void;
  (e: 'emit:downloadPage'): void;
  (e: 'emit:downloadAll'): void;
}

/**
 * DataTable のスロット
 */
export interface DataTableSlots<T = unknown> {
  /** 行。tr を dataList と同じ順に並べ、tr の click で clickRow(row, index) を呼ぶ */
  default?(props: {
    /** 行を選択する。選択している行なら選択を解除する */
    clickRow: (row: T, index: number) => void;
    /** 行を選択してダブルクリックを通知する */
    dblclickRow: (row: T, index: number) => void;
    /** 行のインデックスから、ページをまたいだ1起点の行番号を返す */
    rowNumber: (index: number) => number;
    /** 選択している行のインデックス。選択していなければ -1 */
    selectedIndex: number;
  }): unknown;
  /** 読み込み中の表示。未指定なら既定のスピナー */
  loading?(): unknown;
}

/**
 * ソートの状態
 */
export interface DataTableSortContext {
  /** ソートしているヘッダの id。ソートしていなければ空文字 */
  sortKey: string;
  /** 降順なら true */
  descending: boolean;
}
