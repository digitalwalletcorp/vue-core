import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { h, nextTick } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import HelpPopper from '@/help-popper.vue';
import WarningPopper from '@/warning-popper.vue';

// happy-dom は popover API を持たないので、showPopover / hidePopover を差し替え、開閉はブラウザが発行する toggle イベントを模して進める
const toggle = (panel: Element, newState: 'open' | 'closed'): void => {
  panel.dispatchEvent(Object.assign(new Event('toggle'), { newState }));
};

const pointer = (type: string, pointerType: string): Event => Object.assign(new Event(type, { bubbles: true }), { pointerType });

const rect = (top: number, left: number, width: number, height: number): DOMRect => ({
  top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({})
});

describe('HelpPopper', () => {
  enableAutoUnmount(afterEach);
  let showPopover: ReturnType<typeof vi.fn>;
  let hidePopover: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    showPopover = vi.fn();
    hidePopover = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'showPopover', { value: showPopover, configurable: true });
    Object.defineProperty(HTMLElement.prototype, 'hidePopover', { value: hidePopover, configurable: true });
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true });
  });

  // テンプレート参照がパネルの anchor に渡るのは次の描画なので、1 tick 待つ
  const mountPopper = async (props: Record<string, unknown> = {}) => {
    const wrapper = mount(HelpPopper, {
      props,
      slots: { default: () => h('p', 'help text') },
      attachTo: document.body
    });
    await nextTick();
    const trigger = wrapper.find('.dwui-help-popper');
    const panel = wrapper.find('.dwui-help-popper-popover');
    vi.spyOn(trigger.element, 'getBoundingClientRect').mockReturnValue(rect(400, 500, 20, 20));
    vi.spyOn(panel.element, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 200, 100));
    return { wrapper, trigger, panel };
  };

  it('renders a focusable icon and a manual popover panel linked by aria-describedby', async () => {
    const { trigger, panel } = await mountPopper();
    expect(trigger.attributes('tabindex')).toBe('0');
    expect(trigger.find('svg').exists()).toBe(true);
    expect(panel.attributes('popover')).toBe('manual');
    expect(panel.attributes('role')).toBe('tooltip');
    expect(panel.attributes('id')).toBeTruthy();
    expect(trigger.attributes('aria-describedby')).toBe(panel.attributes('id'));
    expect(panel.classes()).toContain('dwui-arrow');
    expect(panel.text()).toBe('help text');
  });

  it('names the icon with label, and lets an aria-label attribute take precedence', async () => {
    expect((await mountPopper()).trigger.attributes('aria-label')).toBe('Help');
    expect((await mountPopper({ label: 'ヘルプ' })).trigger.attributes('aria-label')).toBe('ヘルプ');
    expect((await mountPopper({ 'aria-label': 'About keywords' })).trigger.attributes('aria-label')).toBe('About keywords');
  });

  it('passes attributes to the icon, not to the panel', async () => {
    const { trigger, panel } = await mountPopper({ class: 'ml4' });
    expect(trigger.classes()).toContain('ml4');
    expect(panel.classes()).not.toContain('ml4');
  });

  it('shows while hovered with a mouse and hides shortly after the pointer leaves', async () => {
    vi.useFakeTimers();
    const { trigger } = await mountPopper();
    trigger.element.dispatchEvent(pointer('pointerenter', 'mouse'));
    expect(showPopover).toHaveBeenCalledTimes(1);
    trigger.element.dispatchEvent(pointer('pointerleave', 'mouse'));
    expect(hidePopover).not.toHaveBeenCalled();
    vi.advanceTimersByTime(150);
    expect(hidePopover).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('stays open while the pointer is over the panel', async () => {
    vi.useFakeTimers();
    const { trigger, panel } = await mountPopper();
    trigger.element.dispatchEvent(pointer('pointerenter', 'mouse'));
    trigger.element.dispatchEvent(pointer('pointerleave', 'mouse'));
    vi.advanceTimersByTime(100);
    panel.element.dispatchEvent(pointer('pointerenter', 'mouse'));
    vi.advanceTimersByTime(1000);
    expect(hidePopover).not.toHaveBeenCalled();

    panel.element.dispatchEvent(pointer('pointerleave', 'mouse'));
    vi.advanceTimersByTime(150);
    expect(hidePopover).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('shows while focused and hides on blur or Esc', async () => {
    const { trigger } = await mountPopper();
    await trigger.trigger('focus');
    expect(showPopover).toHaveBeenCalledTimes(1);
    await trigger.trigger('keydown', { key: 'Escape' });
    expect(hidePopover).toHaveBeenCalledTimes(1);
    await trigger.trigger('blur');
    expect(hidePopover).toHaveBeenCalledTimes(2);
  });

  it('ignores hover events from touch and toggles on tap instead', async () => {
    const { trigger, panel } = await mountPopper();
    trigger.element.dispatchEvent(pointer('pointerenter', 'touch'));
    expect(showPopover).not.toHaveBeenCalled();

    trigger.element.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(showPopover).toHaveBeenCalledTimes(1);
    toggle(panel.element, 'open');

    trigger.element.dispatchEvent(pointer('pointerleave', 'touch'));
    expect(hidePopover).not.toHaveBeenCalled();

    trigger.element.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(hidePopover).toHaveBeenCalledTimes(1);
  });

  it('hides when tapping outside while open, but not when tapping the panel', async () => {
    const { panel } = await mountPopper();
    document.body.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(hidePopover).not.toHaveBeenCalled();

    toggle(panel.element, 'open');
    panel.element.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(hidePopover).not.toHaveBeenCalled();
    document.body.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(hidePopover).toHaveBeenCalledTimes(1);

    toggle(panel.element, 'closed');
    document.body.dispatchEvent(pointer('pointerdown', 'touch'));
    expect(hidePopover).toHaveBeenCalledTimes(1);
  });

  it('places the panel on the right by default and emits open and close', async () => {
    const { wrapper, panel } = await mountPopper();
    toggle(panel.element, 'open');
    await wrapper.vm.$nextTick();
    const style = (panel.element as HTMLElement).style;
    // 右側、上下中央。矢印の高さの分だけアイコンから離す
    expect(style.top).toBe('360px');
    expect(style.left).toBe('531px');
    expect(style.getPropertyValue('--dwui-offset-arrow')).toBe('50px');
    expect(panel.attributes('data-side')).toBe('right');
    expect(wrapper.emitted('emit:open')).toHaveLength(1);

    toggle(panel.element, 'closed');
    expect(wrapper.emitted('emit:close')).toHaveLength(1);
  });

  it('follows the placement prop and drops the arrow when arrow is false', async () => {
    const { panel } = await mountPopper({ placement: 'bottom-start', arrow: false });
    expect(panel.classes()).not.toContain('dwui-arrow');
    toggle(panel.element, 'open');
    const style = (panel.element as HTMLElement).style;
    expect(style.top).toBe('424px');
    expect(style.left).toBe('500px');
  });

  it('replaces the icon with the icon slot', () => {
    const wrapper = mount(HelpPopper, {
      slots: {
        icon: () => h('span', { class: 'my-icon' }, '?'),
        default: () => 'text'
      }
    });
    expect(wrapper.find('.dwui-help-popper svg').exists()).toBe(false);
    expect(wrapper.find('.dwui-help-popper .my-icon').exists()).toBe(true);
  });

  describe('WarningPopper', () => {
    it('renders the warning icon with its own classes', () => {
      const wrapper = mount(WarningPopper, { slots: { default: () => 'warning text' } });
      expect(wrapper.find('.dwui-warning-popper svg').exists()).toBe(true);
      expect(wrapper.find('.dwui-warning-popper-popover').text()).toBe('warning text');
      expect(wrapper.find('.dwui-warning-popper-popover').attributes('popover')).toBe('manual');
      expect(wrapper.find('.dwui-warning-popper').attributes('aria-label')).toBe('Warning');
    });
  });
});
