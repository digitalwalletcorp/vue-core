import { describe, it, expect } from 'vitest';
import { isLabelFunction, resolveLabel } from '@/helpers/label';

describe('label', () => {
  describe('resolveLabel', () => {
    it('returns a string as it is', () => {
      expect(resolveLabel('Save')).toBe('Save');
    });

    it('calls a function and returns its result', () => {
      expect(resolveLabel(() => 'Save')).toBe('Save');
    });

    it('returns an empty string when the label is not given', () => {
      expect(resolveLabel(undefined)).toBe('');
    });
  });

  describe('isLabelFunction', () => {
    it('tells a function from a string and an object', () => {
      expect(isLabelFunction(() => 'Save')).toBe(true);
      expect(isLabelFunction('Save')).toBe(false);
      expect(isLabelFunction({ label: 'Save' })).toBe(false);
      expect(isLabelFunction(null)).toBe(false);
    });
  });
});
