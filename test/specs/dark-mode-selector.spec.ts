import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { h } from 'vue';
import { enableAutoUnmount, mount } from '@vue/test-utils';
import DarkModeSelector from '@/dark-mode-selector.vue';

describe('DarkModeSelector', () => {
  enableAutoUnmount(afterEach);

  let osDark: boolean;
  let osListeners: Array<(event: MediaQueryListEvent) => void>;
  let removeListener: ReturnType<typeof vi.fn>;

  const fireOsChange = (matches: boolean) => {
    osDark = matches;
    for (const listener of osListeners) {
      listener({ matches } as MediaQueryListEvent);
    }
  };

  const fireStorage = (key: string, newValue: string | null) => {
    window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
  };

  const htmlClasses = () => Array.from(document.documentElement.classList);

  beforeEach(() => {
    osDark = false;
    osListeners = [];
    removeListener = vi.fn();
    window.matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return osDark;
      },
      addEventListener: (_: string, listener: (event: MediaQueryListEvent) => void) => {
        osListeners.push(listener);
      },
      removeEventListener: removeListener
    }));
    localStorage.clear();
    document.documentElement.className = '';
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
  });

  it('renders a switch button with both icons', () => {
    const wrapper = mount(DarkModeSelector);
    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('role')).toBe('switch');
    expect(wrapper.classes()).toEqual(['dwui-dark-mode-selector']);
    expect(wrapper.find('.dwui-dark-mode-selector-icon-light svg').exists()).toBe(true);
    expect(wrapper.find('.dwui-dark-mode-selector-icon-dark svg').exists()).toBe(true);
  });

  it('names the switch with label', () => {
    expect(mount(DarkModeSelector).attributes('aria-label')).toBe('Dark mode');
    expect(mount(DarkModeSelector, { props: { label: 'ダークモード' } }).attributes('aria-label')).toBe('ダークモード');
  });

  it('follows the OS setting when nothing is stored', async () => {
    osDark = true;
    const wrapper = mount(DarkModeSelector);
    await wrapper.vm.$nextTick();
    expect(wrapper.attributes('aria-checked')).toBe('true');
    expect(htmlClasses()).toEqual(['dark']);
    expect(localStorage.getItem('dwui-color-scheme')).toBeNull();
    expect(wrapper.emitted('emit:change')).toEqual([['dark']]);
  });

  it('prefers the stored mode over the OS setting', async () => {
    osDark = true;
    localStorage.setItem('dwui-color-scheme', 'light');
    const wrapper = mount(DarkModeSelector);
    await wrapper.vm.$nextTick();
    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(htmlClasses()).toEqual(['light']);
    expect(wrapper.emitted('emit:change')).toEqual([['light']]);
  });

  it('ignores a stored value that is not a mode', async () => {
    localStorage.setItem('dwui-color-scheme', 'auto');
    const wrapper = mount(DarkModeSelector);
    await wrapper.vm.$nextTick();
    expect(htmlClasses()).toEqual(['light']);
  });

  it('toggles the mode, saves it and swaps the html class on click', async () => {
    document.documentElement.className = 'light other';
    const wrapper = mount(DarkModeSelector);
    await wrapper.trigger('click');
    expect(wrapper.attributes('aria-checked')).toBe('true');
    expect(htmlClasses()).toEqual(['other', 'dark']);
    expect(localStorage.getItem('dwui-color-scheme')).toBe('dark');
    await wrapper.trigger('click');
    expect(wrapper.attributes('aria-checked')).toBe('false');
    expect(htmlClasses()).toEqual(['other', 'light']);
    expect(localStorage.getItem('dwui-color-scheme')).toBe('light');
    expect(wrapper.emitted('emit:change')).toEqual([['light'], ['dark'], ['light']]);
  });

  it('follows and saves a change of the OS setting', async () => {
    localStorage.setItem('dwui-color-scheme', 'light');
    const wrapper = mount(DarkModeSelector);
    fireOsChange(true);
    await wrapper.vm.$nextTick();
    expect(wrapper.attributes('aria-checked')).toBe('true');
    expect(htmlClasses()).toEqual(['dark']);
    expect(localStorage.getItem('dwui-color-scheme')).toBe('dark');
    expect(wrapper.emitted('emit:change')).toEqual([['light'], ['dark']]);
  });

  it('follows a change made in another tab', async () => {
    const wrapper = mount(DarkModeSelector);
    fireStorage('dwui-color-scheme', 'dark');
    await wrapper.vm.$nextTick();
    expect(wrapper.attributes('aria-checked')).toBe('true');
    expect(htmlClasses()).toEqual(['dark']);
    fireStorage('other-key', 'light');
    await wrapper.vm.$nextTick();
    expect(htmlClasses()).toEqual(['dark']);
    expect(wrapper.emitted('emit:change')).toEqual([['light'], ['dark']]);
  });

  it('returns to the OS setting when the stored value is removed in another tab', async () => {
    osDark = true;
    localStorage.setItem('dwui-color-scheme', 'light');
    const wrapper = mount(DarkModeSelector);
    fireStorage('dwui-color-scheme', null);
    await wrapper.vm.$nextTick();
    expect(htmlClasses()).toEqual(['dark']);
  });

  it('uses the given storage key', async () => {
    localStorage.setItem('my-theme', 'dark');
    const wrapper = mount(DarkModeSelector, { props: { storageKey: 'my-theme' } });
    await wrapper.vm.$nextTick();
    expect(htmlClasses()).toEqual(['dark']);
    await wrapper.trigger('click');
    expect(localStorage.getItem('my-theme')).toBe('light');
    expect(localStorage.getItem('dwui-color-scheme')).toBeNull();
  });

  it('stops listening when unmounted', async () => {
    const wrapper = mount(DarkModeSelector);
    wrapper.unmount();
    expect(removeListener).toHaveBeenCalledTimes(1);
    fireStorage('dwui-color-scheme', 'dark');
    expect(htmlClasses()).toEqual(['light']);
  });

  it('passes attributes through to the button and does not toggle when disabled', async () => {
    const wrapper = mount(DarkModeSelector, {
      attrs: { class: 'mr4', title: 'Theme', disabled: true }
    });
    expect(wrapper.classes()).toEqual(['dwui-dark-mode-selector', 'mr4']);
    expect(wrapper.attributes('title')).toBe('Theme');
    expect(wrapper.attributes('disabled')).toBeDefined();
    await wrapper.trigger('click');
    expect(htmlClasses()).toEqual(['light']);
  });

  it('replaces the icons with the slots', () => {
    const wrapper = mount(DarkModeSelector, {
      slots: {
        'icon-light': () => h('i', { class: 'sun' }),
        'icon-dark': () => h('i', { class: 'moon' })
      }
    });
    expect(wrapper.find('svg').exists()).toBe(false);
    expect(wrapper.find('.dwui-dark-mode-selector-icon-light i.sun').exists()).toBe(true);
    expect(wrapper.find('.dwui-dark-mode-selector-icon-dark i.moon').exists()).toBe(true);
  });
});
