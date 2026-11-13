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

/** アプリ全体の設定 */
export type VueCoreOptions = {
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
