import { getCurrentInstance, inject } from 'vue';
import type { AppContext } from 'vue';
import { getDefaultAppContext, vueCoreMessages, vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { VueCoreMessageKey, VueCoreOptions, VueCoreTranslate } from '@/helpers/vue-core-options';

/** 翻訳キーと、メッセージに埋め込む値で指定する文字 */
export interface LabelCode {
  /** 翻訳キー。アプリの翻訳に無ければ、そのまま表示する */
  code: string;
  /** メッセージに埋め込む値。文字列の値は、アプリの翻訳にあれば翻訳してから埋め込む */
  bind?: unknown[];
}

/**
 * 表示する文字。
 * 文字列と LabelCode の code は、アプリの翻訳にあるキーなら翻訳し、無ければそのまま表示する。
 * 関数は描画のたびに呼び、返した文字列をそのまま表示する
 */
export type LabelText = string | LabelCode | (() => string);

/** 文字の解決に使う、アプリのコンテキストと翻訳の設定 */
interface LabelContext {
  appContext: AppContext | null | undefined;
  /** VueCoreOptions の translate */
  translate: VueCoreTranslate | undefined;
}

/** アプリの翻訳の関数 */
interface Translator {
  translate: (key: string, values: unknown[]) => string;
  exists: (key: string) => boolean;
}

/**
 * アプリのコンテキストに provide された VueCoreOptions の translate を返す
 *
 * @param {AppContext | null | undefined} appContext
 * @returns {VueCoreTranslate | undefined}
 */
const translateOf = (appContext: AppContext | null | undefined): VueCoreTranslate | undefined => {
  const options = appContext?.provides[vueCoreOptionsKey as symbol] as VueCoreOptions | undefined;
  return options?.translate;
};

/**
 * 文字の解決に使うコンテキストを返す。
 * 指定が無ければ描画中のコンポーネントのもの、それも無ければ VueCore を登録したアプリのものを使う
 *
 * @param {AppContext | null} [appContext]
 * @returns {LabelContext}
 */
const contextOf = (appContext?: AppContext | null): LabelContext => {
  if (appContext == null && getCurrentInstance()) {
    return {
      appContext: getCurrentInstance()?.appContext,
      translate: inject(vueCoreOptionsKey, undefined)?.translate
    };
  }
  const context = appContext ?? getDefaultAppContext();
  return {
    appContext: context,
    translate: translateOf(context)
  };
};

/**
 * アプリの翻訳の関数を取り出す。
 * VueCoreOptions の translate を優先し、無ければグローバルプロパティの $t と $te を使う。どちらも無ければ undefined を返す
 *
 * @param {LabelContext} context
 * @returns {Translator | undefined}
 */
const getTranslator = ({ appContext, translate }: LabelContext): Translator | undefined => {
  if (translate) {
    return {
      translate: (key, values) => translate(key, values),
      exists: (key) => translate(key) !== key
    };
  }
  const properties: Record<string, unknown> | undefined = appContext?.config.globalProperties;
  const { $t, $te } = properties ?? {};
  if (typeof $t !== 'function' || typeof $te !== 'function') {
    return undefined;
  }
  return {
    translate: (key, values) => String($t.call(properties, key, values)),
    exists: (key) => Boolean($te.call(properties, key))
  };
};

/**
 * 文字列が翻訳キーなら翻訳し、キーでなければそのまま返す
 *
 * @param {Translator | undefined} translator
 * @param {string} text
 * @param {unknown[]} [bind] メッセージに埋め込む値
 * @returns {string}
 */
const translateText = (translator: Translator | undefined, text: string, bind: unknown[] = []): string => {
  if (!translator || !text || !translator.exists(text)) {
    return text;
  }
  return translator.translate(text, bind.map((value) => typeof value === 'string' ? translateText(translator, value) : value));
};

/**
 * 文字列を返す関数かを判定する。object を含む型から関数を絞り込むために使う
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isLabelFunction = (value: unknown): value is () => string => typeof value === 'function';

/**
 * LabelCode かを判定する。code と bind 以外のプロパティを持つオブジェクトは LabelCode としない
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export const isLabelCode = (value: unknown): value is LabelCode => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  const { code, bind, ...rest } = value as Record<string, unknown>;
  return typeof code === 'string' && (bind === undefined || Array.isArray(bind)) && Object.keys(rest).length === 0;
};

/**
 * 指定したコンテキストで、LabelText から表示する文字列を得る
 *
 * @param {LabelContext} context
 * @param {LabelText | undefined} label
 * @returns {string} label が未指定なら空文字
 */
const resolveLabelIn = (context: LabelContext, label: LabelText | undefined): string => {
  if (label == null) {
    return '';
  }
  if (typeof label === 'function') {
    return label();
  }
  const translator = getTranslator(context);
  if (typeof label === 'string') {
    return translateText(translator, label);
  }
  return translateText(translator, label.code, label.bind);
};

/**
 * 指定したコンテキストで、ライブラリが表示する文言を得る
 *
 * @param {LabelContext} context
 * @param {VueCoreMessageKey} key 文言のキー
 * @param {LabelText | undefined} override 利用箇所の指定
 * @returns {string}
 */
const resolveLibraryTextIn = (context: LabelContext, key: VueCoreMessageKey, override: LabelText | undefined): string => {
  if (override != null) {
    return resolveLabelIn(context, override);
  }
  const translator = getTranslator(context);
  return translator?.exists(key) ? translator.translate(key, []) : vueCoreMessages[key];
};

/**
 * LabelText から表示する文字列を得る
 *
 * @param {LabelText} [label]
 * @param {AppContext | null} [appContext] 翻訳に使うアプリのコンテキスト
 * @returns {string} label が未指定なら空文字
 */
export const resolveLabel = (label: LabelText | undefined, appContext?: AppContext | null): string => {
  return resolveLabelIn(contextOf(appContext), label);
};

/**
 * ライブラリが表示する文言を得る。利用箇所の指定、アプリの翻訳、英語の既定の順に採る
 *
 * @param {VueCoreMessageKey} key 文言のキー
 * @param {LabelText} [override] 利用箇所の指定
 * @param {AppContext | null} [appContext] 翻訳に使うアプリのコンテキスト
 * @returns {string}
 */
export const resolveLibraryText = (key: VueCoreMessageKey, override?: LabelText, appContext?: AppContext | null): string => {
  return resolveLibraryTextIn(contextOf(appContext), key, override);
};

/** コンポーネントのコンテキストで文字を解決する関数 */
export interface LabelResolver {
  resolveLabel: (label: LabelText | undefined) => string;
  resolveLibraryText: (key: VueCoreMessageKey, override?: LabelText) => string;
}

/**
 * 呼び出したコンポーネントのコンテキストで文字を解決する関数を返す。
 * コンポーネントの setup の中で呼ぶこと
 *
 * @returns {LabelResolver}
 */
export const useLabelResolver = (): LabelResolver => {
  const context = contextOf();
  return {
    resolveLabel: (label) => resolveLabelIn(context, label),
    resolveLibraryText: (key, override) => resolveLibraryTextIn(context, key, override)
  };
};
