import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { computed, createApp, defineComponent, h, inject, nextTick, ref } from 'vue';
import { mount, enableAutoUnmount, flushPromises } from '@vue/test-utils';
import OverlayBox from '@/overlay-box.vue';
import { showFloatingComponent } from '@/helpers/floating-component';
import { closeAllOverlayBoxes, showOverlayBox, useOverlayBox } from '@/helpers/overlay-box';
import type { OverlayBoxContentProps } from '@/helpers/overlay-box';

// happy-dom の dispatchEvent は isTrusted が false になるため、利用者の操作による Escape を模して上書きする
const pressEscape = (target: Element, options: { trusted?: boolean; isComposing?: boolean } = {}): void => {
  const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, isComposing: options.isComposing ?? false });
  Object.defineProperty(event, 'isTrusted', { value: options.trusted ?? true });
  target.dispatchEvent(event);
};

const windowOf = (wrapper: ReturnType<typeof mount>): Element => wrapper.find('.dwui-overlay-box-container').element;

const rect = (top: number, left: number, width: number, height: number): DOMRect => ({
  top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({})
});

// 閉じるアニメーションの終了(after-leave)まで進める
const waitForLeave = async (): Promise<void> => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
};

describe('OverlayBox', () => {
  enableAutoUnmount(afterEach);

  beforeEach(() => {
    document.body.innerHTML = '';
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
  });

  const mountBox = (props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) => {
    return mount(OverlayBox, {
      props: {
        open: true,
        ...props
      },
      slots: {
        default: () => h('p', 'content'),
        ...slots
      },
      attachTo: document.body,
      global: { stubs: { transition: false } }
    });
  };

  describe('rendering', () => {
    it('renders nothing while closed', () => {
      const wrapper = mountBox({ open: false });
      expect(wrapper.find('.dwui-overlay-box').exists()).toBe(false);
    });

    it('renders the window as a dialog labelled by the title', () => {
      const wrapper = mountBox({ title: 'Edit item' });
      const dialog = wrapper.find('[role="dialog"]');
      expect(dialog.classes()).toContain('dwui-overlay-box-container');
      expect(dialog.attributes('aria-modal')).toBeUndefined();
      const title = wrapper.find('.dwui-overlay-box-title');
      expect(title.text()).toBe('Edit item');
      expect(dialog.attributes('aria-labelledby')).toBe(title.attributes('id'));
      expect(wrapper.find('.dwui-overlay-box-body').text()).toBe('content');
    });

    it('replaces the title with the title slot', () => {
      const wrapper = mountBox({ title: 'Edit item' }, { title: () => h('strong', 'Custom') });
      expect(wrapper.find('.dwui-overlay-box-title').html()).toContain('<strong>Custom</strong>');
    });

    it('labels the close button with closeLabel', () => {
      expect(mountBox().find('.dwui-overlay-box-close-button').attributes('aria-label')).toBe('Close');
      expect(mountBox({ closeLabel: '閉じる' }).find('.dwui-overlay-box-close-button').attributes('aria-label')).toBe('閉じる');
    });

    it('calls the functions of the title and closeLabel on every render', async () => {
      const locale = ref('en');
      const texts: Record<string, Record<string, string>> = {
        en: { title: 'Edit item', close: 'Close' },
        ja: { title: '項目の編集', close: '閉じる' }
      };
      const wrapper = mountBox({
        title: () => texts[locale.value].title,
        closeLabel: () => texts[locale.value].close
      });
      expect(wrapper.find('.dwui-overlay-box-title').text()).toBe('Edit item');
      expect(wrapper.find('.dwui-overlay-box-close-button').attributes('aria-label')).toBe('Close');
      locale.value = 'ja';
      await nextTick();
      expect(wrapper.find('.dwui-overlay-box-title').text()).toBe('項目の編集');
      expect(wrapper.find('.dwui-overlay-box-close-button').attributes('aria-label')).toBe('閉じる');
    });

    it('passes attributes through to the root', () => {
      const wrapper = mount(OverlayBox, {
        props: { open: true },
        attrs: {
          class: 'app-box',
          style: 'color: red;'
        },
        attachTo: document.body,
        global: { stubs: { transition: false } }
      });
      const root = wrapper.find('.dwui-overlay-box');
      expect(root.classes()).toEqual(['dwui-overlay-box', 'app-box']);
      expect(root.attributes('style')).toContain('color: red');
    });

    it('covers the window while loading', async () => {
      const wrapper = mountBox();
      expect(wrapper.find('.dwui-overlay-box-loading').exists()).toBe(false);
      await wrapper.setProps({ loading: true });
      expect(wrapper.find('.dwui-overlay-box-loading .dwui-overlay-box-spinner').exists()).toBe(true);
    });

    it('centers the window in the viewport and keeps its top inside', async () => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 200));
      const wrapper = mountBox();
      await nextTick();
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('top: 300px');
      expect(style).toContain('left: 300px');

      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 1000));
      const tall = mountBox();
      await nextTick();
      expect(tall.find('.dwui-overlay-box-container').attributes('style')).toContain('top: 0px');
      vi.restoreAllMocks();
    });
  });

  describe('closing', () => {
    it('closes with the close button and emits closed after leaving', async () => {
      const wrapper = mountBox();
      await wrapper.find('.dwui-overlay-box-close-button').trigger('click');
      expect(wrapper.emitted('update:open')).toEqual([[false]]);
      await wrapper.setProps({ open: false });
      await waitForLeave();
      expect(wrapper.find('.dwui-overlay-box').exists()).toBe(false);
      expect(wrapper.emitted('emit:close')).toHaveLength(1);
    });

    it('closes by clicking the backdrop only with closeOnBackdrop', async () => {
      const wrapper = mountBox();
      await wrapper.find('.dwui-overlay-box-backdrop').trigger('click');
      expect(wrapper.emitted('update:open')).toBeUndefined();

      await wrapper.setProps({ closeOnBackdrop: true });
      await wrapper.find('.dwui-overlay-box-backdrop').trigger('click');
      expect(wrapper.emitted('update:open')).toEqual([[false]]);
    });

    it('closes with the Esc key pressed by the user, but not with a dispatched one', async () => {
      const wrapper = mountBox();
      await nextTick();
      pressEscape(windowOf(wrapper), { trusted: false });
      expect(wrapper.emitted('update:open')).toBeUndefined();
      pressEscape(windowOf(wrapper));
      expect(wrapper.emitted('update:open')).toEqual([[false]]);
    });

    it('does not close with the Esc key pressed outside the box, during IME composition, or inside a dialog', async () => {
      const wrapper = mount(OverlayBox, {
        props: { open: true },
        slots: { default: '<dialog open><input class="in-dialog"></dialog>' },
        attachTo: document.body
      });
      await nextTick();
      pressEscape(document.body);
      pressEscape(windowOf(wrapper), { isComposing: true });
      pressEscape(wrapper.find('.in-dialog').element);
      expect(wrapper.emitted('update:open')).toBeUndefined();
      pressEscape(windowOf(wrapper));
      expect(wrapper.emitted('update:open')).toEqual([[false]]);
    });

    it('closes only the most recently opened box with the Esc key', async () => {
      const first = mountBox();
      await nextTick();
      const second = mountBox();
      await nextTick();
      pressEscape(windowOf(first));
      expect(first.emitted('update:open')).toBeUndefined();
      pressEscape(windowOf(second));
      expect(second.emitted('update:open')).toEqual([[false]]);
      expect(first.emitted('update:open')).toBeUndefined();

      await second.setProps({ open: false });
      pressEscape(windowOf(first));
      expect(first.emitted('update:open')).toEqual([[false]]);
    });
  });

  describe('focus', () => {
    it('moves focus into the window when opened and back when closed', async () => {
      const button = document.createElement('button');
      document.body.appendChild(button);
      button.focus();
      const wrapper = mountBox({ open: false });
      await wrapper.setProps({ open: true });
      expect(document.activeElement).toBe(wrapper.find('.dwui-overlay-box-container').element);

      await wrapper.setProps({ open: false });
      expect(document.activeElement).toBe(button);
    });
  });

  describe('moving and resizing', () => {
    interface PointerInit {
      pointerId?: number;
      pointerType?: string;
      isPrimary?: boolean;
    }
    const pointer = (target: EventTarget, type: string, clientX: number, clientY: number, init: PointerInit = {}): void => {
      target.dispatchEvent(new PointerEvent(type, {
        clientX,
        clientY,
        pointerId: init.pointerId ?? 1,
        pointerType: init.pointerType ?? 'mouse',
        isPrimary: init.isPrimary ?? true,
        bubbles: true,
        cancelable: true
      }));
    };
    const drag = async (target: Element, from: [number, number], to: [number, number], init: PointerInit = {}): Promise<void> => {
      pointer(target, 'pointerdown', from[0], from[1], init);
      pointer(document, 'pointermove', to[0], to[1], init);
      pointer(document, 'pointerup', to[0], to[1], init);
      await nextTick();
    };
    const mountMovable = async (props: Record<string, unknown> = {}) => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 200));
      const wrapper = mountBox(props);
      await nextTick();
      return wrapper;
    };

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('moves the window by dragging the header in header mode', async () => {
      const wrapper = await mountMovable({ dragMode: 'header' });
      const container = wrapper.find('.dwui-overlay-box-container');

      await drag(wrapper.find('.dwui-overlay-box-body').element, [100, 100], [130, 120]);
      expect(container.attributes('style')).toContain('left: 300px');

      await drag(wrapper.find('.dwui-overlay-box-header').element, [100, 100], [130, 120]);
      expect(container.attributes('style')).toContain('top: 320px');
      expect(container.attributes('style')).toContain('left: 330px');
    });

    it('moves the window by dragging the body in body mode', async () => {
      const wrapper = await mountMovable({ dragMode: 'body' });
      await drag(wrapper.find('.dwui-overlay-box-body').element, [100, 100], [90, 110]);
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('top: 310px');
      expect(style).toContain('left: 290px');
    });

    it('does not move the window without dragMode', async () => {
      const wrapper = await mountMovable();
      await drag(wrapper.find('.dwui-overlay-box-header').element, [100, 100], [130, 120]);
      expect(wrapper.find('.dwui-overlay-box-container').attributes('style')).toContain('left: 300px');
    });

    it('moves the window with a touch', async () => {
      const wrapper = await mountMovable({ dragMode: 'header' });
      await drag(wrapper.find('.dwui-overlay-box-header').element, [100, 100], [60, 150], {
        pointerId: 7,
        pointerType: 'touch'
      });
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('top: 350px');
      expect(style).toContain('left: 260px');
    });

    it('ignores the movement of another pointer, such as a second finger', async () => {
      const wrapper = await mountMovable({ dragMode: 'header' });
      const header = wrapper.find('.dwui-overlay-box-header').element;
      pointer(header, 'pointerdown', 100, 100, { pointerId: 1 });
      pointer(document, 'pointermove', 500, 500, { pointerId: 2 });
      pointer(document, 'pointermove', 110, 100, { pointerId: 1 });
      pointer(document, 'pointerup', 110, 100, { pointerId: 1 });
      await nextTick();
      expect(wrapper.find('.dwui-overlay-box-container').attributes('style')).toContain('left: 310px');

      pointer(header, 'pointerdown', 100, 100, {
        pointerId: 2,
        isPrimary: false
      });
      pointer(document, 'pointermove', 200, 200, { pointerId: 2 });
      await nextTick();
      expect(wrapper.find('.dwui-overlay-box-container').attributes('style')).toContain('left: 310px');
    });

    it('stops dragging when the pointer is canceled', async () => {
      const wrapper = await mountMovable({ dragMode: 'header' });
      pointer(wrapper.find('.dwui-overlay-box-header').element, 'pointerdown', 100, 100);
      pointer(document, 'pointermove', 110, 100);
      pointer(document, 'pointercancel', 110, 100);
      pointer(document, 'pointermove', 200, 100);
      await nextTick();
      expect(wrapper.find('.dwui-overlay-box-container').attributes('style')).toContain('left: 310px');
    });

    it('brings the window back when it is dragged too far', async () => {
      const wrapper = await mountMovable({ dragMode: 'header' });
      await drag(wrapper.find('.dwui-overlay-box-header').element, [100, 100], [-900, -900]);
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('top: 0px');
      expect(style).toContain('left: -360px');
    });

    it('resizes the window by dragging the grip, with a mouse or a touch', async () => {
      const wrapper = await mountMovable();
      const grip = wrapper.find('.dwui-overlay-box-resizer').element;
      const container = wrapper.find('.dwui-overlay-box-container');
      await drag(grip, [100, 100], [150, 130]);
      expect(container.attributes('style')).toContain('width: 450px');
      expect(container.attributes('style')).toContain('height: 230px');

      await drag(grip, [100, 100], [80, 110], { pointerType: 'touch' });
      expect(container.attributes('style')).toContain('width: 430px');
      expect(container.attributes('style')).toContain('height: 240px');
    });

    it('keeps the minimum size while resizing', async () => {
      const wrapper = await mountMovable();
      await drag(wrapper.find('.dwui-overlay-box-resizer').element, [100, 100], [-900, -900]);
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('width: 20px');
      expect(style).toContain('height: 20px');
    });

    it('resizes from the other corners and moves the window by the amount it shrinks or grows', async () => {
      const wrapper = await mountMovable();
      const container = wrapper.find('.dwui-overlay-box-container');
      expect(container.attributes('style')).toContain('top: 300px');
      expect(container.attributes('style')).toContain('left: 300px');

      await drag(wrapper.find('.dwui-overlay-box-corner.dwui-top-left').element, [100, 100], [80, 90]);
      expect(container.attributes('style')).toContain('width: 420px');
      expect(container.attributes('style')).toContain('height: 210px');
      expect(container.attributes('style')).toContain('top: 290px');
      expect(container.attributes('style')).toContain('left: 280px');

      await drag(wrapper.find('.dwui-overlay-box-corner.dwui-top-right').element, [100, 100], [130, 110]);
      expect(container.attributes('style')).toContain('width: 450px');
      expect(container.attributes('style')).toContain('height: 200px');
      expect(container.attributes('style')).toContain('top: 300px');
      expect(container.attributes('style')).toContain('left: 280px');

      await drag(wrapper.find('.dwui-overlay-box-corner.dwui-bottom-left').element, [100, 100], [90, 120]);
      expect(container.attributes('style')).toContain('width: 460px');
      expect(container.attributes('style')).toContain('height: 220px');
      expect(container.attributes('style')).toContain('top: 300px');
      expect(container.attributes('style')).toContain('left: 270px');
    });

    it('stops moving the window once the minimum size is reached from the top-left corner', async () => {
      const wrapper = await mountMovable();
      await drag(wrapper.find('.dwui-overlay-box-corner.dwui-top-left').element, [100, 100], [900, 900]);
      const style = wrapper.find('.dwui-overlay-box-container').attributes('style');
      expect(style).toContain('width: 20px');
      expect(style).toContain('height: 20px');
      expect(style).toContain('top: 480px');
      expect(style).toContain('left: 680px');
    });
  });

  describe('showOverlayBox', () => {
    const Content = defineComponent({
      props: {
        message: {
          type: String,
          required: true
        },
        close: {
          type: Function,
          required: true
        },
        setLoading: {
          type: Function,
          required: true
        }
      },
      setup(props) {
        const injected = inject<string>('app-value', 'none');
        return () => h('div', { class: 'content' }, [
          h('span', { class: 'message' }, props.message),
          h('span', { class: 'injected' }, injected),
          h('button', {
            class: 'close',
            onClick: () => props.close()
          }),
          h('button', {
            class: 'loading',
            onClick: () => props.setLoading(true)
          })
        ]);
      }
    });

    it('renders the box at the end of body with the given props and options', () => {
      showOverlayBox(Content, { message: 'hello' }, {
        title: 'Title',
        class: 'app-box'
      });
      const box = document.body.querySelector('.dwui-overlay-box');
      expect(box).not.toBeNull();
      expect(box!.classList.contains('app-box')).toBe(true);
      expect(box!.parentElement!.parentElement).toBe(document.body);
      expect(box!.querySelector('.dwui-overlay-box-title')!.textContent!.trim()).toBe('Title');
      expect(box!.querySelector('.message')!.textContent).toBe('hello');
    });

    it('lets the content close the box, and removes it after closing', async () => {
      showOverlayBox(Content, { message: 'hello' });
      (document.body.querySelector('.content .close') as HTMLButtonElement).click();
      await waitForLeave();
      expect(document.body.querySelector('.dwui-overlay-box')).toBeNull();
      expect(document.body.children).toHaveLength(0);
    });

    it('lets the content and the handle switch the loading', async () => {
      const handle = showOverlayBox(Content, { message: 'hello' });
      (document.body.querySelector('.content .loading') as HTMLButtonElement).click();
      await nextTick();
      expect(document.body.querySelector('.dwui-overlay-box-loading')).not.toBeNull();
      handle.setLoading(false);
      await nextTick();
      expect(document.body.querySelector('.dwui-overlay-box-loading')).toBeNull();
    });

    it('closes the box from the handle', async () => {
      const handle = showOverlayBox(Content, { message: 'hello' });
      handle.close();
      handle.close();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('closes the box with the close button', async () => {
      showOverlayBox(Content, { message: 'hello' });
      (document.body.querySelector('.dwui-overlay-box-close-button') as HTMLButtonElement).click();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('calls onClose once the box has been removed, however it was closed', async () => {
      const onClose = vi.fn();
      const handle = showOverlayBox(Content, { message: 'hello' }, { onClose });
      handle.close();
      expect(onClose).not.toHaveBeenCalled();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(1);

      showOverlayBox(Content, { message: 'hello' }, { onClose });
      (document.body.querySelector('.dwui-overlay-box-close-button') as HTMLButtonElement).click();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(2);

      showOverlayBox(Content, { message: 'hello' }, { onClose });
      closeAllOverlayBoxes();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(3);
    });

    it('closes every open box with closeAllOverlayBoxes', async () => {
      showOverlayBox(Content, { message: 'one' });
      showOverlayBox(Content, { message: 'two' });
      expect(document.body.querySelectorAll('.dwui-overlay-box')).toHaveLength(2);
      closeAllOverlayBoxes();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('gives the content what the app provides when appContext is passed', () => {
      const app = createApp({});
      app.provide('app-value', 'from app');
      showOverlayBox(Content, { message: 'hello' }, { appContext: app._context });
      expect(document.body.querySelector('.injected')!.textContent).toBe('from app');
    });

    it('unwraps refs and computed values in the props and follows their changes', async () => {
      const name = ref('hello');
      const upper = computed(() => name.value.toUpperCase());
      showOverlayBox(Content, { message: upper });
      await nextTick();
      const body = document.body.querySelector('.dwui-overlay-box-body')!;
      expect(body.textContent).toContain('HELLO');
      name.value = 'bye';
      await nextTick();
      expect(body.textContent).toContain('BYE');
    });

    it('passes close and setLoading to the content as props', () => {
      const received = ref<OverlayBoxContentProps>();
      const Spy = defineComponent({
        props: ['close', 'setLoading'],
        setup(props) {
          received.value = props as unknown as OverlayBoxContentProps;
          return () => h('div');
        }
      });
      showOverlayBox(Spy);
      expect(typeof received.value?.close).toBe('function');
      expect(typeof received.value?.setLoading).toBe('function');
    });
  });
  describe('useOverlayBox', () => {
    const Content = defineComponent({
      props: ['close', 'setLoading'],
      setup() {
        const injected = inject<string>('app-value', 'none');
        return () => h('span', { class: 'injected' }, injected);
      }
    });

    const Owner = defineComponent({
      setup() {
        const { showOverlayBox: open } = useOverlayBox();
        return () => h('button', {
          class: 'open-box',
          onClick: () => open(Content)
        });
      }
    });

    const waitForClose = async (): Promise<void> => {
      await nextTick();
      await new Promise((resolve) => setTimeout(resolve, 50));
      await flushPromises();
    };

    it('closes the boxes it opened when the owner is unmounted', async () => {
      const wrapper = mount(Owner, {
        attachTo: document.body,
        global: { stubs: { transition: false } }
      });
      await wrapper.find('.open-box').trigger('click');
      showOverlayBox(Content);
      expect(document.body.querySelectorAll('.dwui-overlay-box')).toHaveLength(2);

      wrapper.unmount();
      await waitForClose();
      expect(document.body.querySelectorAll('.dwui-overlay-box')).toHaveLength(1);
    });

    it('gives the content the app context of the owner', async () => {
      const wrapper = mount(Owner, {
        attachTo: document.body,
        global: {
          provide: { 'app-value': 'from owner app' },
          stubs: { transition: false }
        }
      });
      await wrapper.find('.open-box').trigger('click');
      expect(document.body.querySelector('.dwui-overlay-box .injected')!.textContent).toBe('from owner app');
      wrapper.unmount();
    });

    it('closes a box opened from a FloatingComponent when the window closes', async () => {
      const floating = showFloatingComponent(Owner);
      (document.body.querySelector('.open-box') as HTMLButtonElement).click();
      expect(document.body.querySelectorAll('.dwui-overlay-box')).toHaveLength(1);

      floating.close();
      await waitForClose();
      await waitForClose();
      expect(document.body.children).toHaveLength(0);
    });

    it('throws when called outside setup', () => {
      expect(() => useOverlayBox()).toThrow('useOverlayBox() must be called inside setup().');
    });
  });
});
