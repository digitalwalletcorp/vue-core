import { describe, it, expect } from 'vitest';
import { formatTimestamp } from '@/internal/date-format';

describe('date-format', () => {
  describe('formatTimestamp', () => {
    const date = new Date('2026-11-04T01:02:03Z');

    it('formats the time in the timezone with its offset', () => {
      expect(formatTimestamp('Asia/Tokyo', date)).toBe('2026-11-04 10:02:03+09:00');
      expect(formatTimestamp('Asia/Kolkata', date)).toBe('2026-11-04 06:32:03+05:30');
      expect(formatTimestamp('America/Los_Angeles', date)).toBe('2026-11-03 17:02:03-08:00');
    });

    it('formats the time in UTC with +00:00 for UTC and an empty string', () => {
      expect(formatTimestamp('UTC', date)).toBe('2026-11-04 01:02:03+00:00');
      expect(formatTimestamp('', date)).toBe('2026-11-04 01:02:03+00:00');
    });

    it('shows midnight as 00', () => {
      expect(formatTimestamp('Asia/Tokyo', new Date('2026-11-04T15:00:00Z'))).toBe('2026-11-05 00:00:00+09:00');
    });

    it('formats the current time when no date is given', () => {
      expect(formatTimestamp('UTC')).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\+00:00$/);
    });

    it('throws RangeError for an unknown timezone', () => {
      expect(() => formatTimestamp('Mars/Olympus', date)).toThrow(RangeError);
    });
  });
});
