import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import HelpButton from '@/help-button.vue';

// happy-dom は popover API を持たないので、開閉はブラウザが発行する toggle イベントを模して進める
const toggle = (panel: Element, newState: 'open' | 'closed'): void => {
  panel.dispatchEvent(Object.assign(new Event('toggle'), { newState }));
};

const rect = (top: number, left: number, width: number, height: number): DOMRect => ({
  top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({})
});

describe('HelpButton', () => {
  enableAutoUnmount(afterEach);
  let hidePopover: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    hidePopover = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', { value: hidePopover, configurable: true });
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true });
  });

  // テンプレート参照がパネルの anchor に渡るのは次の描画なので、1 tick 待つ
  const mountHelp = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(HelpButton, {
      props,
      slots: { default: () => h('p', 'help text') },
      attachTo: document.body
    });
    await nextTick();
    const button = wrapper.find('button');
    const panel = wrapper.find('.dwui-help-button-popover');
    vi.spyOn(button.element, 'getBoundingClientRect').mockReturnValue(rect(400, 500, 20, 20));
    vi.spyOn(panel.element, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 200, 100));
    return { wrapper, button, panel };
  };

  it('renders a non-submit button with the question icon and a hidden popover panel', async () => {
    const { wrapper, button, panel } = await mountHelp();
    expect(button.attributes('type')).toBe('button');
    expect(button.classes()).toEqual(['dwui-help-button']);
    expect(button.find('svg').exists()).toBe(true);
    expect(panel.attributes('popover')).toBe('auto');
    expect(panel.classes()).not.toContain('dwui-arrow');
    expect(panel.text()).toBe('help text');
    expect(wrapper.emitted('emit:open')).toBeUndefined();
  });

  it('makes the button the invoker of the panel', async () => {
    const { button, panel } = await mountHelp();
    expect(button.element.popoverTargetElement).toBe(panel.element);
  });

  it('names the button with label, and lets an aria-label attribute take precedence', async () => {
    expect(mount(HelpButton).find('button').attributes('aria-label')).toBe('Help');
    expect(mount(HelpButton, { props: { label: 'ヘルプ' } }).find('button').attributes('aria-label')).toBe('ヘルプ');
    expect(mount(HelpButton, { attrs: { 'aria-label': 'About keywords' } }).find('button').attributes('aria-label')).toBe('About keywords');
  });

  it('passes attributes to the button, not to the panel', async () => {
    const { button, panel } = await mountHelp({ 'aria-label': 'Keywords help', class: 'ml4', disabled: true });
    expect(button.attributes('aria-label')).toBe('Keywords help');
    expect(button.classes()).toContain('ml4');
    expect(button.attributes('disabled')).toBeDefined();
    expect(panel.attributes('aria-label')).toBeUndefined();
    expect(panel.classes()).not.toContain('ml4');
  });

  it('positions the panel below the button and shows it when opened', async () => {
    const { wrapper, panel } = await mountHelp();
    toggle(panel.element, 'open');
    await wrapper.vm.$nextTick();
    const style = (panel.element as HTMLElement).style;
    expect(style.top).toBe('424px');
    expect(style.left).toBe('500px');
    expect(style.visibility).toBe('visible');
    expect(panel.attributes('data-side')).toBe('bottom');
    expect(wrapper.emitted('emit:open')).toHaveLength(1);
  });

  it('follows the placement prop', async () => {
    const { panel } = await mountHelp({ placement: 'right' });
    toggle(panel.element, 'open');
    const style = (panel.element as HTMLElement).style;
    expect(style.top).toBe('360px');
    expect(style.left).toBe('524px');
  });

  it('adds an arrow pointing at the button when arrow is set', async () => {
    const { wrapper, panel } = await mountHelp({ arrow: true });
    expect(panel.classes()).toContain('dwui-arrow');
    toggle(panel.element, 'open');
    await wrapper.vm.$nextTick();
    const style = (panel.element as HTMLElement).style;
    // 矢印の高さの分だけボタンから離す
    expect(style.top).toBe('431px');
    expect(style.getPropertyValue('--dwui-offset-arrow')).toBe('12px');
  });

  it('hides the panel again and emits close when closed', async () => {
    const { wrapper, panel } = await mountHelp();
    toggle(panel.element, 'open');
    toggle(panel.element, 'closed');
    expect((panel.element as HTMLElement).style.visibility).toBe('');
    expect(wrapper.emitted('emit:close')).toHaveLength(1);
  });

  it('follows the button on scroll outside the panel and on window resize while open', async () => {
    const { button, panel } = await mountHelp();
    const style = (panel.element as HTMLElement).style;
    const buttonRect = vi.spyOn(button.element, 'getBoundingClientRect');

    buttonRect.mockReturnValue(rect(300, 500, 20, 20));
    document.dispatchEvent(new Event('scroll', { bubbles: true }));
    expect(style.top).toBe('');

    toggle(panel.element, 'open');
    expect(style.top).toBe('324px');

    buttonRect.mockReturnValue(rect(200, 500, 20, 20));
    document.dispatchEvent(new Event('scroll', { bubbles: true }));
    expect(style.top).toBe('224px');

    buttonRect.mockReturnValue(rect(100, 500, 20, 20));
    panel.element.dispatchEvent(new Event('scroll', { bubbles: true }));
    expect(style.top).toBe('224px');

    window.dispatchEvent(new Event('resize'));
    expect(style.top).toBe('124px');
    expect(hidePopover).not.toHaveBeenCalled();
  });

  it('stops following after close and after unmount', async () => {
    const { wrapper, button, panel } = await mountHelp();
    const style = (panel.element as HTMLElement).style;
    const buttonRect = vi.spyOn(button.element, 'getBoundingClientRect');

    toggle(panel.element, 'open');
    toggle(panel.element, 'closed');
    buttonRect.mockReturnValue(rect(300, 500, 20, 20));
    window.dispatchEvent(new Event('resize'));
    expect(style.top).toBe('424px');

    toggle(panel.element, 'open');
    expect(style.top).toBe('324px');
    wrapper.unmount();
    buttonRect.mockReturnValue(rect(200, 500, 20, 20));
    window.dispatchEvent(new Event('resize'));
    expect(style.top).toBe('324px');
  });

  it('replaces the icon with the icon slot', () => {
    const wrapper = mount(HelpButton, {
      slots: {
        icon: () => h('span', { class: 'my-icon' }, '?'),
        default: () => 'text'
      }
    });
    expect(wrapper.find('button svg').exists()).toBe(false);
    expect(wrapper.find('button .my-icon').exists()).toBe(true);
  });
});
