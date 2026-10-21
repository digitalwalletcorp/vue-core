import { describe, it, expect, vi, beforeEach } from 'vitest';
import { h } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import CopyButton from '@/copy-button.vue';

describe('CopyButton', () => {
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  it('renders a non-submit button with the memo icon', () => {
    const wrapper = mount(CopyButton, { props: { value: 'abc' } });
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.classes()).toEqual(['dwui-copy-button']);
    expect(wrapper.find('svg').exists()).toBe(true);
  });

  it('copies the value as a string and emits copied', async () => {
    const wrapper = mount(CopyButton, { props: { value: 12345 } });
    await wrapper.trigger('click');
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith('12345');
    expect(wrapper.emitted('emit:copy')).toEqual([['12345']]);
    expect(wrapper.emitted('emit:error')).toBeUndefined();
  });

  it('calls a function value at click time', async () => {
    let current = 'first';
    const wrapper = mount(CopyButton, { props: { value: () => current } });
    current = 'second';
    await wrapper.trigger('click');
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith('second');
    expect(wrapper.emitted('emit:copy')).toEqual([['second']]);
  });

  it('emits failed with the error when the clipboard rejects', async () => {
    const error = new Error('denied');
    writeText.mockRejectedValue(error);
    const wrapper = mount(CopyButton, { props: { value: 'abc' } });
    await wrapper.trigger('click');
    await flushPromises();
    expect(wrapper.emitted('emit:error')).toEqual([[error]]);
    expect(wrapper.emitted('emit:copy')).toBeUndefined();
  });

  it('passes attributes through to the button', async () => {
    const wrapper = mount(CopyButton, {
      props: { value: 'abc' },
      attrs: { class: 'ml4', title: 'Copy', disabled: true }
    });
    expect(wrapper.classes()).toEqual(['dwui-copy-button', 'ml4']);
    expect(wrapper.attributes('title')).toBe('Copy');
    expect(wrapper.attributes('disabled')).toBeDefined();
    await wrapper.trigger('click');
    await flushPromises();
    expect(writeText).not.toHaveBeenCalled();
  });

  it('names the button with label only while it shows the default icon', () => {
    expect(mount(CopyButton, { props: { value: 'abc' } }).attributes('aria-label')).toBe('Copy');
    expect(mount(CopyButton, { props: { value: 'abc', label: 'コピー' } }).attributes('aria-label')).toBe('コピー');
    const withText = mount(CopyButton, { props: { value: 'abc' }, slots: { default: 'Copy ID' } });
    expect(withText.attributes('aria-label')).toBeUndefined();
    expect(withText.text()).toBe('Copy ID');
  });

  it('replaces the icon with the default slot', () => {
    const wrapper = mount(CopyButton, {
      props: { value: 'abc' },
      slots: { default: () => h('i', { class: 'custom' }) }
    });
    expect(wrapper.find('svg').exists()).toBe(false);
    expect(wrapper.find('i.custom').exists()).toBe(true);
  });
});
