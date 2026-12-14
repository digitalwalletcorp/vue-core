import { describe, it, expect } from 'vitest';
import { toMessageContent, toMessageText } from '@/internal/message';

describe('message', () => {
  describe('toMessageContent', () => {
    const resolveLabel = (): string => 'resolved';

    it('resolves a string, a function and a LabelCode', () => {
      expect(toMessageContent('text', resolveLabel)).toBe('resolved');
      expect(toMessageContent(() => 'text', resolveLabel)).toBe('resolved');
      expect(toMessageContent({ code: 'key', bind: [1] }, resolveLabel)).toBe('resolved');
    });

    it('returns an object that is not a LabelCode as it is', () => {
      const response = { code: 'E001', message: 'Invalid' };
      const error = new Error('boom');
      expect(toMessageContent(response, resolveLabel)).toBe(response);
      expect(toMessageContent(error, resolveLabel)).toBe(error);
    });

    it('resolves the label of an IconMessage, keeping the other items', () => {
      expect(toMessageContent({ icon: 'diamond', label: 'text', iconColor: '#f09536', iconAlign: 'top' }, resolveLabel)).toEqual({
        icon: 'diamond',
        label: 'resolved',
        iconColor: '#f09536',
        iconAlign: 'top'
      });
      expect(toMessageContent({ icon: 'pushpin', label: { code: 'key' } }, resolveLabel)).toEqual({ icon: 'pushpin', label: 'resolved' });
    });

    it('shows a label that is not a LabelText as a string, and drops an unknown icon', () => {
      expect(toMessageContent({ icon: 'diamond', label: 123 }, resolveLabel)).toEqual({ icon: 'diamond', label: '123' });
      expect(toMessageContent({ icon: 'diamond', label: false }, resolveLabel)).toEqual({ icon: 'diamond', label: 'false' });
      expect(toMessageContent({ icon: 'diamond', label: null }, resolveLabel)).toEqual({ icon: 'diamond', label: '' });
      expect(toMessageContent({ icon: 'star', label: 'text' }, resolveLabel)).toEqual({ icon: undefined, label: 'resolved' });
    });

    it('returns an object as it is when it lacks icon or label, or has an item that an IconMessage does not have', () => {
      const extraItem = { icon: 'diamond', label: 'text', id: 1 };
      const noLabel = { icon: 'diamond' };
      const noIcon = { label: 'text' };
      expect(toMessageContent(extraItem, resolveLabel)).toBe(extraItem);
      expect(toMessageContent(noLabel, resolveLabel)).toBe(noLabel);
      expect(toMessageContent(noIcon, resolveLabel)).toBe(noIcon);
    });

    it('formats an error of axios, and omits the parts that have no value', () => {
      expect(toMessageContent({
        isAxiosError: true,
        message: 'Request failed',
        config: {
          method: 'post',
          url: '/api/save'
        },
        response: { status: 500 }
      }, resolveLabel)).toBe('[post] /api/save [500] Request failed');
      expect(toMessageContent({ name: 'AxiosError', message: 'Network Error', config: { url: '/api/save' } }, resolveLabel)).toBe('/api/save Network Error');
    });
  });

  describe('toMessageText', () => {
    it('returns the label of a resolved IconMessage', () => {
      expect(toMessageText({ icon: 'diamond', label: 'Section1' })).toBe('Section1');
    });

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
