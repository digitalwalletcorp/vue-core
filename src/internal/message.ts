/** オブジェクト・配列を表す JSON 文字列か判定するためのパターン */
const JSON_LIKE_PATTERN = /^\s*[[{]/;

/**
 * 文字列またはオブジェクトを、ダイアログやウィンドウに表示するテキストにする
 * オブジェクトは 2 スペースで字下げした JSON 風のテキストにする。読みやすさを優先し、JSON として元に戻せる形にはしない
 * ・JSON 文字列を値に持つ項目は、オブジェクトとして展開する
 * ・文字列の値はエスケープせず、改行や引用符もそのまま出す
 * ・Error は name と message、bigint は文字列、循環参照は "[Circular]" にし、undefined と関数の項目は省く
 *
 * @param {string | object} message
 * @returns {string}
 */
export function toMessageText(message: string | object): string {
  if (typeof message === 'string') {
    return message;
  }
  if (message instanceof Error) {
    return String(message);
  }
  return formatValue(message, 0, '', []) ?? String(message);
}

/**
 * オブジェクトまたは配列を表す JSON 文字列ならパースした値を、それ以外なら undefined を返す
 *
 * @param {string} value
 * @returns {unknown}
 */
function parseJsonLike(value: string): unknown {
  if (!JSON_LIKE_PATTERN.test(value)) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === 'object' && parsed !== null ? parsed : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 値を表示用のテキストにする。JSON に出力しない値(undefined・関数・symbol)は undefined を返す
 *
 * @param {unknown} value
 * @param {number} depth ルートを 0 とするネストの深さ
 * @param {string} key 親オブジェクトでのキー。toJSON に渡す
 * @param {object[]} ancestors 処理中の親オブジェクト。循環参照の検出に使う
 * @returns {string | undefined}
 */
function formatValue(value: unknown, depth: number, key: string, ancestors: object[]): string | undefined {
  switch (typeof value) {
    case 'string': {
      const parsed = parseJsonLike(value);
      return parsed === undefined ? `"${value}"` : formatValue(parsed, depth, key, ancestors);
    }
    case 'number':
    case 'boolean':
      return String(value);
    case 'bigint':
      return `"${value.toString()}"`;
    case 'object': {
      if (value === null) {
        return 'null';
      }
      if (value instanceof Error) {
        return `"${String(value)}"`;
      }
      const { toJSON } = value as { toJSON?: (key: string) => unknown };
      if (typeof toJSON === 'function') {
        return formatValue(toJSON.call(value, key), depth, key, ancestors);
      }
      if (ancestors.includes(value)) {
        return '"[Circular]"';
      }
      ancestors.push(value);
      try {
        return formatContainer(value, depth, ancestors);
      } finally {
        ancestors.pop();
      }
    }
    default:
      return undefined;
  }
}

/**
 * オブジェクトまたは配列の要素を整形して括弧で囲む
 *
 * @param {object} value
 * @param {number} depth
 * @param {object[]} ancestors
 * @returns {string}
 */
function formatContainer(value: object, depth: number, ancestors: object[]): string {
  const isArray = Array.isArray(value);
  const entries: string[] = [];
  if (isArray) {
    for (let i = 0; i < value.length; i++) {
      entries.push(formatValue(value[i], depth + 1, String(i), ancestors) ?? 'null');
    }
  } else {
    for (const [key, item] of Object.entries(value)) {
      const formatted = formatValue(item, depth + 1, key, ancestors);
      if (formatted !== undefined) {
        entries.push(`"${key}": ${formatted}`);
      }
    }
  }
  const [open, close] = isArray ? ['[', ']'] : ['{', '}'];
  if (entries.length === 0) {
    return `${open}${close}`;
  }
  const indent = '  '.repeat(depth + 1);
  const closeIndent = '  '.repeat(depth);
  return `${open}\n${indent}${entries.join(`,\n${indent}`)}\n${closeIndent}${close}`;
}
