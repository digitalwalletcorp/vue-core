import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import CopyButton from '@/copy-button.vue';
import { closeAllSnackbars } from '@/helpers/snackbar';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';

const snackbars = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('.dwui-snackbar')];

describe('CopyButton', () => {
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    document.body.innerHTML = '';
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  afterEach(async () => {
    vi.useRealTimers();
    closeAllSnackbars();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await flushPromises();
  });

  it('renders a focusable element of the button role with the memo icon', () => {
    const wrapper = mount(CopyButton, { props: { value: 'abc' } });
    expect(wrapper.element.tagName).toBe('SPAN');
    expect(wrapper.attributes('role')).toBe('button');
    expect(wrapper.attributes('tabindex')).toBe('0');
    expect(wrapper.attributes('aria-disabled')).toBeUndefined();
    expect(wrapper.classes()).toEqual(['dwui-copy-button']);
    expect(wrapper.find('svg').exists()).toBe(true);
  });

  it('copies the value with the Enter key and the Space key', async () => {
    const wrapper = mount(CopyButton, { props: { value: 'abc' } });
    await wrapper.trigger('keydown', { key: 'Enter' });
    await wrapper.trigger('keydown', { key: ' ' });
    await flushPromises();
    expect(writeText).toHaveBeenCalledTimes(2);
  });

  it('stays usable in a disabled fieldset', async () => {
    const wrapper = mount({
      components: { CopyButton },
      template: '<fieldset disabled><CopyButton value="abc" /></fieldset>'
    }, { attachTo: document.body });
    wrapper.find<HTMLElement>('.dwui-copy-button').element.click();
    await flushPromises();
    expect(writeText).toHaveBeenCalledWith('abc');
    wrapper.unmount();
  });

  it('does not copy and leaves the tab order when disabled is true', async () => {
    const wrapper = mount(CopyButton, { props: { value: 'abc', disabled: true } });
    expect(wrapper.attributes('aria-disabled')).toBe('true');
    expect(wrapper.attributes('tabindex')).toBeUndefined();
    await wrapper.trigger('click');
    await wrapper.trigger('keydown', { key: 'Enter' });
    await flushPromises();
    expect(writeText).not.toHaveBeenCalled();
    expect(wrapper.emitted('emit:copy')).toBeUndefined();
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
      attrs: { class: 'ml4', title: 'Copy' }
    });
    expect(wrapper.classes()).toEqual(['dwui-copy-button', 'ml4']);
    expect(wrapper.attributes('title')).toBe('Copy');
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

describe('CopyButton copiedMessage', () => {
  // test-utils の既定の stub が TransitionGroup を置き換えると、閉じた snackbar の after-leave が発火せず表示領域が残る
  const mountCopyButton = (props: Record<string, unknown>, provide: Record<symbol, unknown> = {}) => {
    return mount(CopyButton, {
      props: { value: 'abc', ...props },
      global: {
        provide,
        stubs: { 'transition-group': false }
      }
    });
  };
  let writeText: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    document.body.innerHTML = '';
    writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  });

  afterEach(async () => {
    vi.useRealTimers();
    closeAllSnackbars();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await flushPromises();
  });

  it('shows the message in a snackbar after copying', async () => {
    const wrapper = mountCopyButton({ copiedMessage: 'Copied the ID.' });
    await wrapper.trigger('click');
    await flushPromises();
    await nextTick();
    expect(snackbars().map((element) => element.title)).toEqual(['Copied the ID.']);
  });

  it('does not show a snackbar without copiedMessage, nor when the copy fails', async () => {
    const wrapper = mountCopyButton({});
    await wrapper.trigger('click');
    await flushPromises();
    writeText.mockRejectedValue(new Error('denied'));
    const failed = mountCopyButton({ copiedMessage: 'Copied.' });
    await failed.trigger('click');
    await flushPromises();
    await nextTick();
    expect(snackbars()).toHaveLength(0);
  });

  it('closes the snackbar after copiedDuration', async () => {
    const wrapper = mountCopyButton({ copiedMessage: 'Copied.', copiedDuration: 20 });
    await wrapper.trigger('click');
    await flushPromises();
    await nextTick();
    expect(snackbars()).toHaveLength(1);
    await new Promise((resolve) => setTimeout(resolve, 100));
    await flushPromises();
    expect(snackbars()).toHaveLength(0);
  });

  it('shows the time in the timezone of vueCoreOptionsKey', async () => {
    vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
    const wrapper = mountCopyButton({ copiedMessage: 'Copied.' }, { [vueCoreOptionsKey as symbol]: { snackbar: { timezone: 'Asia/Tokyo' } } });
    await wrapper.trigger('click');
    await flushPromises();
    await nextTick();
    expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-04 10:02:03+09:00');
  });
});
