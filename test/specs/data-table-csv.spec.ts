import { describe, it, expect } from 'vitest';
import { headersToCsvColumns, rowToCsvColumns } from '@/helpers/data-table-csv';
import { compareValues, getValueByPath, stringifyValue } from '@/internal/data-table-value';
import type { DataTableHeader } from '@/types/data-table';

interface Row {
  id: number;
  name: string;
  amount: string;
  address: { city: string };
}

const headers: DataTableHeader<Row>[] = [
  { id: 'no', label: 'No.', csv: [{ key: '$index' }] },
  { id: 'id', label: 'ID', csv: true },
  { id: 'name', label: () => 'Name', csv: [{ label: 'Full name' }, { key: 'address.city', label: 'City' }, { key: 'x', disabled: true }] },
  { id: 'amount', label: 'Amount', csv: [{ format: (row) => Number(row.amount.replace(/,/g, '')) }] },
  { id: 'hidden', label: 'Hidden' }
];

const row: Row = { id: 1, name: 'Taro', amount: '1,234', address: { city: 'Tokyo' } };

describe('data-table-csv', () => {

  describe('headersToCsvColumns', () => {
    it('lists the column names of headers that have csv, resolving label functions', () => {
      expect(headersToCsvColumns(headers)).toEqual(['No.', 'ID', 'Full name', 'City', 'Amount']);
    });

    it('returns an empty list when no header has csv', () => {
      expect(headersToCsvColumns([{ id: 'a', label: 'A' }])).toEqual([]);
    });
  });

  describe('rowToCsvColumns', () => {
    it('takes values by key, path, format and $index in the same order as the column names', () => {
      expect(rowToCsvColumns(headers, row, 42)).toEqual([42, 1, 'Taro', 'Tokyo', 1234]);
    });

    it('returns undefined for $index when no row number is given', () => {
      expect(rowToCsvColumns(headers, row)[0]).toBeUndefined();
    });
  });

  describe('getValueByPath', () => {
    it('follows dots and brackets, and returns undefined when a part is missing', () => {
      const obj = { a: { b: [{ c: 'x' }] } };
      expect(getValueByPath(obj, 'a.b[0].c')).toBe('x');
      expect(getValueByPath(obj, 'a.b.0.c')).toBe('x');
      expect(getValueByPath(obj, 'a.z.c')).toBeUndefined();
      expect(getValueByPath(null, 'a')).toBeUndefined();
    });
  });

  describe('compareValues', () => {
    it('treats null and undefined as the smallest', () => {
      expect(compareValues(null, 'a', 'string')).toBeLessThan(0);
      expect(compareValues('a', undefined, 'string')).toBeGreaterThan(0);
      expect(compareValues(null, undefined, 'string')).toBe(0);
    });

    it('compares numbers after stripping separators', () => {
      expect(compareValues('1,234', '999', 'number')).toBeGreaterThan(0);
      expect(compareValues(10, '9', 'number')).toBeGreaterThan(0);
      expect(compareValues('abc', 1, 'number')).toBeLessThan(0);
    });

    it('compares booleans including their string forms', () => {
      expect(compareValues('true', false, 'boolean')).toBeGreaterThan(0);
      expect(compareValues('0', 'on', 'boolean')).toBeLessThan(0);
    });

    it('compares strings and objects lexically', () => {
      expect(compareValues('a', 'b', 'string')).toBeLessThan(0);
      expect(compareValues({ a: 2 }, { a: 1 }, 'object')).toBeGreaterThan(0);
    });
  });

  describe('stringifyValue', () => {
    it('converts bigint to a string and gives up on circular structures', () => {
      expect(stringifyValue({ id: 9007199254740993n })).toBe('{"id":"9007199254740993"}');
      const circular: Record<string, unknown> = {};
      circular.self = circular;
      expect(stringifyValue(circular)).toBe('');
    });
  });
});
