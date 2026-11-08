import { describe, it, expect } from 'vitest';
import { mount } from '@vue/test-utils';
import HighlightText from '@/highlight-text.vue';

describe('HighlightText', () => {
  it('wraps every match in a mark element', () => {
    const wrapper = mount(HighlightText, {
      props: {
        text: 'test is a test',
        word: 'test'
      }
    });
    expect(wrapper.html()).toBe('<span class="dwui-highlight-text"><mark>test</mark> is a <mark>test</mark></span>');
  });

  it('ignores case only when ignoreCase is set', () => {
    expect(mount(HighlightText, {
      props: {
        text: 'This Is',
        word: 'is'
      }
    }).findAll('mark').map(mark => mark.text())).toEqual(['is']);
    expect(mount(HighlightText, {
      props: {
        text: 'This Is',
        word: 'is',
        ignoreCase: true
      }
    }).findAll('mark').map(mark => mark.text())).toEqual(['is', 'Is']);
  });

  it('treats regular expression symbols in the word as characters', () => {
    const wrapper = mount(HighlightText, {
      props: {
        text: 'a.b axb (a|b)',
        word: 'a.b'
      }
    });
    expect(wrapper.findAll('mark').map(mark => mark.text())).toEqual(['a.b']);
    expect(mount(HighlightText, {
      props: {
        text: '(a|b)',
        word: '(a|b)'
      }
    }).findAll('mark').map(mark => mark.text())).toEqual(['(a|b)']);
  });

  it('shows the text as it is when the word is empty', () => {
    for (const word of ['', null, undefined]) {
      const wrapper = mount(HighlightText, {
        props: {
          text: 'abc',
          word
        }
      });
      expect(wrapper.find('mark').exists()).toBe(false);
      expect(wrapper.text()).toBe('abc');
    }
  });

  it('renders nothing inside when the text is null or undefined', () => {
    expect(mount(HighlightText, { props: { word: 'a' } }).text()).toBe('');
    expect(mount(HighlightText, {
      props: {
        text: null,
        word: 'a'
      }
    }).text()).toBe('');
  });

  it('renders the text without interpreting it as HTML', () => {
    const wrapper = mount(HighlightText, {
      props: {
        text: '<b>abc</b>',
        word: 'b'
      }
    });
    expect(wrapper.find('b').exists()).toBe(false);
    expect(wrapper.text()).toBe('<b>abc</b>');
    expect(wrapper.findAll('mark')).toHaveLength(3);
  });
});
