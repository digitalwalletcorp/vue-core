import { describe, it, expect, vi, afterEach } from 'vitest';
import { defineComponent, h, markRaw, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import AccordionSection from '@/accordion-section.vue';
import type { LabelPreset } from '@/label-icon.vue';
import { mockResizeObserver } from '#/helpers/resize-observer';

// mount()はpropsをreactiveで包むため、コンポーネントをmarkRawしておかないとVueが警告を出す
const OpenIcon = markRaw(defineComponent({
  props: { size: { type: String, default: undefined } },
  setup: props => () => h('svg', { 'data-expand-icon': '', 'data-size': props.size })
}));
const CloseIcon = markRaw(defineComponent({
  setup: () => () => h('svg', { 'data-collapse-icon': '' })
}));

const expandPreset: LabelPreset = { icon: OpenIcon, iconProps: { size: '12px' }, label: () => 'OPEN' };
const collapsePreset: LabelPreset = { icon: CloseIcon, label: 'CLOSE' };

/**
 * 中身が縮められる高さのAccordionSectionをマウントする
 *
 * @param {Parameters<typeof mount>[1]} options
 * @returns {Promise<ReturnType<typeof mount>>}
 */
const mountShrinkable = async (options: Parameters<typeof mount>[1] = {}) => {
  const { resize } = mockResizeObserver();
  const wrapper = mount(AccordionSection, options);
  resize(100);
  await nextTick();
  return wrapper;
};

describe('AccordionSection', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('shrink', () => {
    it('follows v-model:expanded and asks the parent to update it', async () => {
      const onUpdate = vi.fn();
      const wrapper = await mountShrinkable({ props: { expanded: false, 'onUpdate:expanded': onUpdate } });
      expect(wrapper.find('[role="button"]').attributes('aria-expanded')).toBe('false');
      await wrapper.find('[role="button"]').trigger('click');
      expect(onUpdate).toHaveBeenCalledExactlyOnceWith(true);
      expect(wrapper.find('[role="button"]').attributes('aria-expanded')).toBe('false');

      await wrapper.setProps({ expanded: true });
      expect(wrapper.find('[role="button"]').attributes('aria-expanded')).toBe('true');
      expect(wrapper.find('.dwui-accordion-section-contents').classes()).toContain('dwui-expanded');
    });

    it('is collapsed by default and expanded when initialExpand is true', async () => {
      const collapsed = await mountShrinkable();
      expect(collapsed.find('[role="button"]').attributes('aria-expanded')).toBe('false');
      expect(collapsed.find('.dwui-accordion-section-contents').classes()).toContain('dwui-shrunk');

      const expanded = await mountShrinkable({ props: { initialExpand: true } });
      expect(expanded.find('[role="button"]').attributes('aria-expanded')).toBe('true');
      expect(expanded.find('.dwui-accordion-section-contents').classes()).toContain('dwui-expanded');
    });

    it('toggles the contents', async () => {
      const wrapper = await mountShrinkable();
      await wrapper.find('[role="button"]').trigger('click');
      expect(wrapper.find('.dwui-accordion-section-contents').classes()).toContain('dwui-expanded');
      await wrapper.find('[role="button"]').trigger('click');
      expect(wrapper.find('.dwui-accordion-section-contents').classes()).toContain('dwui-shrunk');
    });

    it('does not show the toggle when the contents are lower than the shrunk height', async () => {
      const { resize } = mockResizeObserver();
      const wrapper = mount(AccordionSection);
      resize(30);
      await nextTick();
      expect(wrapper.find('[role="button"]').exists()).toBe(false);
      expect(wrapper.find('.dwui-accordion-section-contents').classes()).not.toContain('dwui-shrunk');
    });

    it('shows the toggle once the contents become taller', async () => {
      const { resize } = mockResizeObserver();
      const wrapper = mount(AccordionSection);
      // 隠れたタブの中にあるなど、表示されていない間は高さが0になる
      resize(0);
      await nextTick();
      expect(wrapper.find('[role="button"]').exists()).toBe(false);

      resize(100);
      await nextTick();
      expect(wrapper.find('[role="button"]').exists()).toBe(true);
    });

    it('marks the contents not to be faded when noGradient is true', async () => {
      const wrapper = await mountShrinkable({ props: { noGradient: true } });
      expect(wrapper.find('.dwui-accordion-section-contents').classes()).toContain('dwui-no-gradient');
    });

    it('disables the toggle', async () => {
      const wrapper = await mountShrinkable({ props: { disabled: true } });
      const toggle = wrapper.find('[role="button"]');
      expect(toggle.attributes('aria-disabled')).toBe('true');
      expect(toggle.attributes('tabindex')).toBeUndefined();
      await toggle.trigger('click');
      await toggle.trigger('keydown', { key: 'Enter' });
      expect(toggle.attributes('aria-expanded')).toBe('false');
    });

    it('toggles with the Enter key and the Space key', async () => {
      const wrapper = await mountShrinkable();
      const toggle = wrapper.find('[role="button"]');
      expect(toggle.attributes('tabindex')).toBe('0');
      await toggle.trigger('keydown', { key: 'Enter' });
      expect(toggle.attributes('aria-expanded')).toBe('true');
      await toggle.trigger('keydown', { key: ' ' });
      expect(toggle.attributes('aria-expanded')).toBe('false');
    });
  });

  describe('toggle contents', () => {
    it('shows the triangle when nothing is given', async () => {
      const wrapper = await mountShrinkable();
      expect(wrapper.find('[role="button"] .dwui-label-icon').exists()).toBe(false);
      expect(wrapper.find('[role="button"] svg').exists()).toBe(true);
    });

    it('shows only the icons from the slots', async () => {
      const wrapper = await mountShrinkable({
        slots: { 'expand-icon': () => h('i', { 'data-slot-open': '' }), 'collapse-icon': () => h('i', { 'data-slot-close': '' }) }
      });
      expect(wrapper.find('[role="button"] [data-slot-open]').exists()).toBe(true);
      expect(wrapper.find('[role="button"] .dwui-label').exists()).toBe(false);

      await wrapper.find('[role="button"]').trigger('click');
      expect(wrapper.find('[role="button"] [data-slot-close]').exists()).toBe(true);
      expect(wrapper.find('[role="button"] [data-slot-open]').exists()).toBe(false);
    });

    it('shows only the labels', async () => {
      const wrapper = await mountShrinkable({ props: { expandLabel: 'More', collapseLabel: 'Less' } });
      expect(wrapper.find('[role="button"] .dwui-label').text()).toBe('More');
      expect(wrapper.find('[role="button"] svg').exists()).toBe(false);

      await wrapper.find('[role="button"]').trigger('click');
      expect(wrapper.find('[role="button"] .dwui-label').text()).toBe('Less');
    });

    it('shows the icon and the label of the presets', async () => {
      const wrapper = await mountShrinkable({ props: { expandPreset, collapsePreset } });
      expect(wrapper.find('[role="button"] [data-expand-icon]').attributes('data-size')).toBe('12px');
      expect(wrapper.find('[role="button"] .dwui-label').text()).toBe('OPEN');

      await wrapper.find('[role="button"]').trigger('click');
      expect(wrapper.find('[role="button"] [data-collapse-icon]').exists()).toBe(true);
      expect(wrapper.find('[role="button"] .dwui-label').text()).toBe('CLOSE');
    });

    it('prefers the slot and the label to the preset, separately', async () => {
      const iconOnly = await mountShrinkable({
        props: { expandPreset },
        slots: { 'expand-icon': () => h('i', { 'data-slot-open': '' }) }
      });
      expect(iconOnly.find('[role="button"] [data-slot-open]').exists()).toBe(true);
      expect(iconOnly.find('[role="button"] [data-expand-icon]').exists()).toBe(false);
      expect(iconOnly.find('[role="button"] .dwui-label').text()).toBe('OPEN');

      const labelOnly = await mountShrinkable({ props: { expandPreset, expandLabel: 'More' } });
      expect(labelOnly.find('[role="button"] [data-expand-icon]').exists()).toBe(true);
      expect(labelOnly.find('[role="button"] .dwui-label').text()).toBe('More');
    });
  });

  describe('attributes', () => {
    it('applies class and style to the root element', () => {
      mockResizeObserver();
      const wrapper = mount(AccordionSection, { attrs: { class: 'text-humble', style: 'margin-top: 4px;' } });
      expect(wrapper.classes()).toEqual(expect.arrayContaining(['dwui-accordion-section', 'text-humble']));
      expect(wrapper.attributes('style')).toContain('margin-top: 4px');
    });
  });
});
