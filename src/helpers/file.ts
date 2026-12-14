/**
 * ファイルの保存を助ける関数
 * DOM を参照するため、ブラウザでのみ動作する
 */

export interface SaveFileOptions {
  /** ArrayBuffer を渡したときのファイルの MIME タイプ */
  mimeType?: string;
}

/** ダウンロードが始まる前に URL を失効させないよう、クリックから片付けまで待つ時間(ミリ秒) */
const CLEANUP_DELAY = 1000;

/**
 * ブラウザでダウンロードを実行してファイルを保存する。
 * 文字列は DataURL として扱う。data を省略すると空のファイルを保存する
 *
 * @param {string} filename 保存するファイル名
 * @param {string | Blob | ArrayBuffer | null} [data] 保存する内容
 * @param {SaveFileOptions} [options]
 * @returns {Promise<void>} ダウンロードを開始して片付けが終わると解決する
 */
export function saveFile(filename: string, data?: string | Blob | ArrayBuffer | null, options?: SaveFileOptions): Promise<void> {
  return new Promise((resolve) => {
    const link = document.createElement('a');
    link.download = filename;
    let objectUrl: string | undefined;
    if (typeof data === 'string') {
      link.href = data;
    } else {
      const blob = data instanceof Blob ? data : new Blob(data ? [data] : [], { type: options?.mimeType });
      objectUrl = URL.createObjectURL(blob);
      link.href = objectUrl;
    }
    link.addEventListener('click', () => {
      setTimeout(() => {
        if (objectUrl) {
          URL.revokeObjectURL(objectUrl);
        }
        link.remove();
        resolve();
      }, CLEANUP_DELAY);
    });
    // DOM に入れてからクリックしないとダウンロードが始まらないブラウザがある
    document.body.appendChild(link);
    link.click();
  });
}
