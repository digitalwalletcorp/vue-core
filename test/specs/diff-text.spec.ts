import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import DiffText from '@/diff-text.vue';

const segments = (wrapper: ReturnType<typeof mount>): [string, string][] => wrapper.findAll('.dwui-diff-text > span')
  .map(span => [span.classes()[0], span.text()]);

describe('DiffText', () => {
  it('wraps the unchanged, removed and added parts in spans with their classes', () => {
    const wrapper = mount(DiffText, {
      props: {
        before: 'abc',
        after: 'abd'
      }
    });
    expect(segments(wrapper)).toEqual([
      ['dwui-diff-text-same', 'ab'],
      ['dwui-diff-text-removed', 'c'],
      ['dwui-diff-text-added', 'd']
    ]);
    expect(wrapper.text()).toBe('abcd');
  });

  it('ignores case when ignoreCase is set', () => {
    const wrapper = mount(DiffText, {
      props: {
        before: 'ABC',
        after: 'abc',
        ignoreCase: true
      }
    });
    expect(segments(wrapper).map(([type]) => type)).toEqual(['dwui-diff-text-same']);
  });

  it('treats null and undefined as an empty string', () => {
    expect(segments(mount(DiffText, {
      props: {
        before: null,
        after: 'a'
      }
    }))).toEqual([['dwui-diff-text-added', 'a']]);
    expect(segments(mount(DiffText, { props: { before: 'a' } }))).toEqual([['dwui-diff-text-removed', 'a']]);
    expect(mount(DiffText).findAll('.dwui-diff-text > span')).toHaveLength(0);
  });

  it('renders the text without interpreting it as HTML', () => {
    const wrapper = mount(DiffText, {
      props: {
        before: '<b>',
        after: '<i>'
      }
    });
    expect(wrapper.find('b').exists()).toBe(false);
    expect(wrapper.text()).toBe('<bi>');
  });
});
