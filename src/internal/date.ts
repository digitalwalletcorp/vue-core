/**
 * 時刻を snackbar に表示する書式(yyyy-MM-dd HH:mm:ss+09:00)の文字列にする。
 * タイムゾーンが不正なときは RangeError をスローする
 *
 * @param {string} timezone IANA のタイムゾーン名。空文字は UTC
 * @param {Date} [date] 整形する時刻。省略時は現在時刻
 * @returns {string}
 */
export function formatTimestamp(timezone: string, date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone || 'UTC',
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZoneName: 'longOffset'
  }).formatToParts(date);
  const valueOf = (type: Intl.DateTimeFormatPartTypes): string => parts.find((part) => part.type === type)?.value ?? '';
  // UTC は 'GMT' だけになるため、他のタイムゾーンと同じ形に揃える
  const offset = valueOf('timeZoneName').replace(/^GMT/, '') || '+00:00';
  return `${valueOf('year')}-${valueOf('month')}-${valueOf('day')} ${valueOf('hour')}:${valueOf('minute')}:${valueOf('second')}${offset}`;
}
