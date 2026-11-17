import type { AppContext, InjectionKey, MaybeRefOrGetter, Plugin } from 'vue';
import type { Props } from '@/data-table.vue';
import type { DataTableCsvOptions, DownloadDataTableAllOptions } from '@/helpers/data-table';

/**
 * DataTable のアプリ既定の設定。vueCoreOptionsKey の dataTable で渡す。
 * props のうちデータと表示の状態を除いた項目を持ち、DataTable の props に同じ名前の指定があればそちらが優先される
 */
export type DataTableOptions = Partial<Omit<Props, 'dataList' | 'headers' | 'loading' | 'totalCount' | 'current' | 'limit'>>;

/** snackbar のアプリ既定の設定。vueCoreOptionsKey の snackbar で渡す */
export type SnackbarOptions = {
  /**
   * 時刻を表示するタイムゾーン(IANA名)。未指定か空文字なら UTC、false なら時刻を表示しない。
   * ref や関数で渡すと表示するたびに読むため、利用者が選んだタイムゾーンの変化に追従する。
   * showSnackbar() の timezone に指定があればそちらが優先される
   */
  timezone?: MaybeRefOrGetter<string | false | undefined>;
};

/**
 * DataTable の CSV ダウンロードのアプリ既定の設定。vueCoreOptionsKey の csv で渡す。
 * useDataTableDownload() が返す関数の既定になり、呼び出しの options に同じ名前の指定があればそちらが優先される
 */
export type CsvOptions = DataTableCsvOptions & Pick<DownloadDataTableAllOptions, 'confirmMessage' | 'progress'>;

/**
 * 翻訳キーを文言にする関数。翻訳が無いキーは、そのまま返す
 *
 * @param {string} key 翻訳キー
 * @param {unknown[]} [params] メッセージに埋め込む値
 * @returns {string}
 */
export type VueCoreTranslate = (key: string, params?: unknown[]) => string;

/** アプリ全体の設定 */
export type VueCoreOptions = {
  /** 表示する文字の翻訳。未指定なら、アプリのグローバルプロパティの $t と $te で翻訳する */
  translate?: VueCoreTranslate;
  /** DataTable のアプリ既定の設定 */
  dataTable?: DataTableOptions;
  /** snackbar のアプリ既定の設定 */
  snackbar?: SnackbarOptions;
  /** DataTable の CSV ダウンロードのアプリ既定の設定 */
  csv?: CsvOptions;
};

/**
 * アプリ全体の設定を provide/inject するためのキー
 * provide は任意。画面の上位または app.provide で使う
 */
export const vueCoreOptionsKey: InjectionKey<VueCoreOptions> = Symbol('dwui-vue-core-options');

/**
 * ライブラリが表示する文言の英語の既定。翻訳キーと文言の対応
 * アプリの翻訳ファイルに展開すると、翻訳の元にできる
 */
export const vueCoreMessages = {
  'dwui.modal-dialog.ok': 'OK',
  'dwui.modal-dialog.yes': 'YES',
  'dwui.modal-dialog.no': 'NO',
  'dwui.modal-dialog.cancel': 'CANCEL',
  'dwui.overlay-box.close': 'Close',
  'dwui.floating-component.close': 'Close',
  'dwui.floating-component.copy': 'Copy',
  'dwui.floating-component.copied': 'Copied',
  'dwui.snackbar.clear-all': 'Clear all',
  'dwui.copy-button.copy': 'Copy',
  'dwui.help-popper.help': 'Help',
  'dwui.help-button.help': 'Help',
  'dwui.warning-popper.warning': 'Warning',
  'dwui.dark-mode-selector.dark-mode': 'Dark mode',
  'dwui.data-table.total-count': 'Total',
  'dwui.data-table.total-unit': '',
  'dwui.data-table.limit': 'Rows per page',
  'dwui.data-table.no-data': 'No data found',
  'dwui.data-table.page-number': 'Page',
  'dwui.data-table.download-page': 'Download this page',
  'dwui.data-table.download-all': 'Download all',
  'dwui.data-table.first-page': 'First page',
  'dwui.data-table.previous-page': 'Previous page',
  'dwui.data-table.previous-pages': 'Previous pages',
  'dwui.data-table.next-pages': 'Next pages',
  'dwui.data-table.next-page': 'Next page',
  'dwui.data-table.last-page': 'Last page',
  'dwui.data-table.confirm-download-all': 'This may take a while. Do you want to continue?',
  'dwui.data-table.downloading-all': 'Downloading all data. Please wait a moment.',
  'dwui.data-table.download': 'Download',
  'dwui.data-table.headers-required': 'This feature is not supported because no headers are specified. This may be a configuration mistake, so please check the settings.'
} as const;

/** ライブラリが表示する文言のキー */
export type VueCoreMessageKey = keyof typeof vueCoreMessages;

let defaultAppContext: AppContext | undefined;

/**
 * body に描画する部品へ引き継ぐ、アプリのコンテキストの既定値を返す。
 * VueCore を登録していなければ undefined を返す
 *
 * @returns {AppContext | undefined}
 */
export const getDefaultAppContext = (): AppContext | undefined => {
  return defaultAppContext;
};

/**
 * アプリ全体の設定を provide し、body に描画する部品へアプリのコンテキストを引き継ぐプラグイン。
 * 登録すると、show 系の関数で開いた部品の中でも、アプリに登録したプラグイン・コンポーネント・provide を使える。
 * 複数のアプリに登録した場合は、最後に登録したアプリのコンテキストを引き継ぐ
 */
export const VueCore: Plugin<[VueCoreOptions?]> = {
  install(app, options) {
    app.provide(vueCoreOptionsKey, options ?? {});
    // サーバではリクエストごとにアプリが作られるため、コンテキストを保持しない
    if (typeof document !== 'undefined') {
      // eslint-disable-next-line no-underscore-dangle -- プラグインからアプリのコンテキストを得る手段が app._context しかないため
      defaultAppContext = app._context;
    }
  }
};
