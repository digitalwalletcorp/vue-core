import { describe, it, expect } from 'vitest';
import { toMessageText } from '@/internal/message';

describe('message', () => {
  describe('toMessageText', () => {
    it('returns a string as it is', () => {
      expect(toMessageText('line1\nline2')).toBe('line1\nline2');
    });

    it('formats an object with two-space indentation', () => {
      expect(toMessageText({ id: 1, ok: true, name: 'Taro', none: null, list: [1, 'a'] })).toBe('{\n  "id": 1,\n  "ok": true,\n  "name": "Taro",\n  "none": null,\n  "list": [\n    1,\n    "a"\n  ]\n}');
    });

    it('shows empty containers on one line', () => {
      expect(toMessageText({ a: {}, b: [] })).toBe('{\n  "a": {},\n  "b": []\n}');
    });

    it('expands a JSON string as an object and leaves other strings unescaped', () => {
      expect(toMessageText({ payload: '{"id":1,"text":"a\\"b"}', path: 'C:\\dir', text: 'x\ny' })).toBe('{\n  "payload": {\n    "id": 1,\n    "text": "a"b"\n  },\n  "path": "C:\\dir",\n  "text": "x\ny"\n}');
    });

    it('does not expand a string that is not an object or an array', () => {
      expect(toMessageText({ a: '[not json', b: '123', c: '{' })).toBe('{\n  "a": "[not json",\n  "b": "123",\n  "c": "{"\n}');
    });

    it('converts bigint, Error, Date and circular references, and drops undefined and functions', () => {
      const circular: Record<string, unknown> = { id: 9007199254740993n, error: new TypeError('bad'), at: new Date(Date.UTC(2026, 0, 1)), none: undefined, fn: () => 1 };
      circular.self = circular;
      expect(toMessageText(circular)).toBe('{\n  "id": "9007199254740993",\n  "error": "TypeError: bad",\n  "at": "2026-01-01T00:00:00.000Z",\n  "self": "[Circular]"\n}');
    });

    it('shows an Error as its name and message', () => {
      expect(toMessageText(new RangeError('out of range'))).toBe('RangeError: out of range');
    });

    it('shows undefined array items as null', () => {
      expect(toMessageText([undefined, 1])).toBe('[\n  null,\n  1\n]');
    });
  });
});
