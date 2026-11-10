import type { ComponentInternalInstance, ComponentPublicInstance } from 'vue';

/**
 * Vue コンポーネントの実装・デバッグを助ける関数
 * いずれも DOM を参照するため、ブラウザでのみ動作する
 */

export interface FindElementOptions {
  /** 見つからないときに待つ時間(ミリ秒) */
  timeout?: number;
  /** 変化を監視する範囲。この要素の中の DOM が変わるたびに finder を呼び直す */
  root?: Node;
}

/**
 * finder が要素を返すまで待ち、その要素を返す。
 * 最初に一度 finder を呼び、見つからなければ root の中の DOM が変わるたびに呼び直す。
 * timeout までに見つからなければ null を返す
 *
 * @param {() => T | null | undefined} finder 要素を探す関数。見つからなければ null か undefined を返す
 * @param {FindElementOptions} [options]
 * @returns {Promise<T | null>}
 */
export function findElement<T extends Element>(finder: () => T | null | undefined, options?: FindElementOptions): Promise<T | null> {
  const found = finder();
  if (found) {
    return Promise.resolve(found);
  }
  const timeout = options?.timeout ?? 3000;
  const root = options?.root ?? document.body;
  return new Promise((resolve, reject) => {
    const stop = () => {
      observer.disconnect();
      clearTimeout(timer);
    };
    const observer = new MutationObserver(() => {
      try {
        const element = finder();
        if (element) {
          stop();
          resolve(element);
        }
      } catch (e) {
        stop();
        reject(e);
      }
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributes: true
    });
    const timer = setTimeout(() => {
      stop();
      resolve(null);
    }, timeout);
  });
}

/**
 * root の中で selector に一致する要素のうち、属性 attributeName の値が attributeValue である最初の要素の位置を返す。
 * 位置は selector に一致する要素の中での順番(0 始まり)で、見つからなければ -1 を返す
 *
 * @param {ParentNode | null | undefined} root 探す範囲。省略すると document.body
 * @param {string} selector CSS セレクタ
 * @param {string} attributeName 属性名
 * @param {string} attributeValue 属性値
 * @returns {number}
 */
export function findElementIndex(root: ParentNode | null | undefined, selector: string, attributeName: string, attributeValue: string): number {
  const elements = Array.from((root ?? document.body).querySelectorAll(selector));
  return elements.findIndex(element => element.getAttribute(attributeName) === attributeValue);
}

/** 操作できる要素。無効・読み取り専用は除く */
const FOCUSABLE_SELECTOR = [
  'button:not([disabled])',
  'input:not([disabled]):not([readonly]):not([type="hidden"])',
  'textarea:not([disabled]):not([readonly])',
  'select:not([disabled])',
  'a[href]',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable]:not([contenteditable="false"])'
].join(',');

/**
 * root の中で、最初に操作できる要素(ボタン・入力欄・リンクなど)を返す。
 * 無効(disabled、aria-disabled="true"、無効な fieldset の中)、読み取り専用、表示されていない要素は除く。
 * 見つからなければ null を返す
 *
 * @param {ParentNode | null | undefined} root 探す範囲
 * @returns {HTMLElement | null}
 */
export function findFirstFocusable(root: ParentNode | null | undefined): HTMLElement | null {
  if (!root) {
    return null;
  }
  const candidates = root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  for (const element of candidates) {
    if (element.closest('[aria-disabled="true"], fieldset[disabled]')) {
      continue;
    }
    if (typeof element.checkVisibility === 'function' && !element.checkVisibility()) {
      continue;
    }
    return element;
  }
  return null;
}

export interface ComponentTraceEntry {
  /** コンポーネント名。SFC ではファイル名から付く。名前を持たなければ undefined */
  name?: string;
  /** SFC のファイルパス。開発ビルドでのみ付き、本番ビルドでは undefined */
  file?: string;
  /** 受け取っている props のキー */
  propKeys: string[];
}

/**
 * instance から親をたどり、各コンポーネントの名前・ファイル・props のキーを、instance に近い順に返す。
 * エラーが起きたコンポーネントの位置をログに残すためのもので、app.config.errorHandler の第2引数をそのまま渡せる
 *
 * @param {ComponentPublicInstance | ComponentInternalInstance | null} instance
 * @returns {ComponentTraceEntry[]}
 */
export function getComponentTrace(instance: ComponentPublicInstance | ComponentInternalInstance | null): ComponentTraceEntry[] {
  const entries: ComponentTraceEntry[] = [];
  let current: ComponentInternalInstance | null = instance && '$' in instance ? instance.$ : instance;
  while (current) {
    // __name / __file は SFC のコンパイラが付けるもの
    const { __name: sfcName, name, __file: file } = current.type as { __name?: string; name?: string; __file?: string };
    entries.push({
      name: sfcName ?? name,
      file,
      propKeys: Object.keys(current.props)
    });
    current = current.parent;
  }
  return entries;
}
