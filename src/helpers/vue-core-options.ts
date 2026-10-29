import type { InjectionKey } from 'vue';
import type { Props } from '@/data-table.vue';

/**
 * DataTable のアプリ既定の設定。vueCoreOptionsKey の dataTable で渡す。
 * props のうちデータと表示の状態を除いた項目を持ち、DataTable の props に同じ名前の指定があればそちらが優先される
 */
export type DataTableOptions = Partial<Omit<Props, 'dataList' | 'headers' | 'loading' | 'totalCount' | 'current' | 'limit'>>;

/** アプリ全体の設定 */
export type VueCoreOptions = {
  /** DataTable のアプリ既定の設定 */
  dataTable?: DataTableOptions;
};

/**
 * アプリ全体の設定を provide/inject するためのキー
 * provide は任意。画面の上位または app.provide で使う
 */
export const vueCoreOptionsKey: InjectionKey<VueCoreOptions> = Symbol('dwui-vue-core-options');
