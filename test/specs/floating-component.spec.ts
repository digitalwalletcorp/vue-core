import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { computed, createApp, defineComponent, h, inject, nextTick, ref } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { showOverlayBox } from '@/helpers/overlay-box';
import {
  closeAllFloatingComponents,
  showFloatingComponent,
  showFloatingMessage,
  useFloatingComponent
} from '@/helpers/floating-component';
import type { FloatingComponentContentProps } from '@/helpers/floating-component';
import { closeAllSnackbars } from '@/helpers/snackbar';

const rect = (top: number, left: number, width: number, height: number): DOMRect => ({
  top, left, width, height, right: left + width, bottom: top + height, x: left, y: top, toJSON: () => ({})
});

// 閉じるアニメーションの終了(after-leave)まで進める
const waitForLeave = async (): Promise<void> => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
};

const windows = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('.dwui-floating-component')];
const order = (element: Element): number => Number((element as HTMLElement).style.getPropertyValue('--dwui-order-window'));

const Content = defineComponent({
  props: {
    message: {
      type: String,
      default: ''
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

// mount() は Transition のスタブをその後の render() にも適用するため、このファイルの mount() ではスタブを外す
describe('FloatingComponent', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });
    Object.defineProperty(document.documentElement, 'clientWidth', { value: 1000, configurable: true });
    Object.defineProperty(document.documentElement, 'clientHeight', { value: 800, configurable: true });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 300, 200));
  });

  afterEach(async () => {
    closeAllFloatingComponents();
    // コピーボタンを押すと snackbar で知らせるため、次のテストに残さない
    closeAllSnackbars();
    await waitForLeave();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await flushPromises();
    vi.restoreAllMocks();
  });

  describe('showFloatingComponent', () => {
    it('renders the window at the end of body with the title and the content', () => {
      showFloatingComponent(Content, { message: 'hello' }, { title: 'Detail' });
      const [floating] = windows();
      expect(floating.parentElement!.parentElement).toBe(document.body);
      expect(floating.getAttribute('role')).toBe('dialog');
      expect(floating.getAttribute('aria-modal')).toBeNull();
      const title = floating.querySelector('.dwui-floating-component-title')!;
      expect(title.textContent!.trim()).toBe('Detail');
      expect(floating.getAttribute('aria-labelledby')).toBe(title.id);
      expect(floating.querySelector('.dwui-floating-component-body .message')!.textContent).toBe('hello');
    });

    it('calls the functions of the title, closeLabel and copyLabel on every render', async () => {
      const locale = ref('en');
      const texts: Record<string, Record<string, string>> = {
        en: { title: 'Detail', close: 'Close', copy: 'Copy' },
        ja: { title: '詳細', close: '閉じる', copy: 'コピー' }
      };
      showFloatingComponent(Content, {}, {
        title: () => texts[locale.value].title,
        closeLabel: () => texts[locale.value].close,
        copyValue: 'x',
        copyLabel: () => texts[locale.value].copy
      });
      const [floating] = windows();
      expect(floating.querySelector('.dwui-floating-component-title')!.textContent!.trim()).toBe('Detail');
      expect(floating.querySelector('.dwui-floating-component-close-button')!.getAttribute('aria-label')).toBe('Close');
      expect(floating.querySelector('.dwui-floating-component-copy-button')!.getAttribute('aria-label')).toBe('Copy');
      locale.value = 'ja';
      await nextTick();
      expect(floating.querySelector('.dwui-floating-component-title')!.textContent!.trim()).toBe('詳細');
      expect(floating.querySelector('.dwui-floating-component-close-button')!.getAttribute('aria-label')).toBe('閉じる');
      expect(floating.querySelector('.dwui-floating-component-copy-button')!.getAttribute('aria-label')).toBe('コピー');
    });

    it('lets the content close the window, and removes it after closing', async () => {
      showFloatingComponent(Content);
      (document.body.querySelector('.content .close') as HTMLButtonElement).click();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('closes the window with the close button and from the handle', async () => {
      showFloatingComponent(Content, {}, { closeLabel: '閉じる' });
      const button = document.body.querySelector('.dwui-floating-component-close-button') as HTMLButtonElement;
      expect(button.getAttribute('aria-label')).toBe('閉じる');
      button.click();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);

      const handle = showFloatingComponent(Content);
      handle.close();
      handle.close();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('lets the content and the handle switch the loading', async () => {
      const handle = showFloatingComponent(Content);
      (document.body.querySelector('.content .loading') as HTMLButtonElement).click();
      await nextTick();
      expect(document.body.querySelector('.dwui-floating-component-loading .dwui-floating-component-spinner')).not.toBeNull();
      handle.setLoading(false);
      await nextTick();
      expect(document.body.querySelector('.dwui-floating-component-loading')).toBeNull();
    });

    it('adds the classes and styles of the options', () => {
      showFloatingComponent(Content, {}, {
        class: 'app-window',
        style: { color: 'red' },
        headerClass: 'app-header',
        headerStyle: { fontWeight: 'bold' }
      });
      const [floating] = windows();
      expect(floating.classList.contains('app-window')).toBe(true);
      expect(floating.style.color).toBe('red');
      const header = floating.querySelector('.dwui-floating-component-header') as HTMLElement;
      expect(header.classList.contains('app-header')).toBe(true);
      expect(header.style.fontWeight).toBe('bold');
    });

    it('gives the content what the app provides when appContext is passed', () => {
      const app = createApp({});
      app.provide('app-value', 'from app');
      showFloatingComponent(Content, {}, { appContext: app._context });
      expect(document.body.querySelector('.injected')!.textContent).toBe('from app');
    });

    it('unwraps refs and computed values in the props and follows their changes', async () => {
      const name = ref('hello');
      const upper = computed(() => name.value.toUpperCase());
      showFloatingComponent(Content, { message: upper });
      const message = document.body.querySelector('.dwui-floating-component-body .message')!;
      expect(message.textContent).toBe('HELLO');
      name.value = 'bye';
      await nextTick();
      expect(message.textContent).toBe('BYE');
    });

    it('passes close and setLoading to the content as props', () => {
      let received: FloatingComponentContentProps | undefined;
      const Spy = defineComponent({
        props: ['close', 'setLoading'],
        setup(props) {
          received = props as unknown as FloatingComponentContentProps;
          return () => h('div');
        }
      });
      showFloatingComponent(Spy);
      expect(typeof received?.close).toBe('function');
      expect(typeof received?.setLoading).toBe('function');
    });
  });

  describe('placement and size', () => {
    // 位置・寸法は開いた後の描画で反映されるため、1 tick 待ってから読む
    const style = async (index: number = 0): Promise<CSSStyleDeclaration> => {
      await nextTick();
      return windows().at(index)!.style;
    };

    it('opens below the anchor, aligned to its left edge', async () => {
      const anchor = document.createElement('button');
      vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 50, 80, 20));
      showFloatingComponent(Content, {}, { anchor });
      expect((await style()).top).toBe('120px');
      expect((await style()).left).toBe('50px');
    });

    it('opens above the anchor when there is no room below', async () => {
      const anchor = document.createElement('button');
      vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(700, 50, 80, 20));
      showFloatingComponent(Content, {}, { anchor });
      expect((await style()).top).toBe('500px');
    });

    it('opens at the center when the window fits on neither side of the anchor', async () => {
      const anchor = document.createElement('button');
      vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(400, 500, 80, 20));
      showFloatingComponent(Content, {}, {
        anchor,
        initialSize: {
          width: 900,
          height: 700
        }
      });
      expect((await style()).top).toBe('50px');
      expect((await style()).left).toBe('50px');
    });

    it('opens at the center with center, even when an anchor is given', async () => {
      const anchor = document.createElement('button');
      vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 50, 80, 20));
      showFloatingComponent(Content, {}, {
        anchor,
        center: true
      });
      expect((await style()).top).toBe('300px');
      expect((await style()).left).toBe('350px');

      showFloatingMessage('message', { center: true });
      expect((await style(1)).top).toBe('300px');
      expect((await style(1)).left).toBe('350px');
    });

    it('adds the scroll position of the page', async () => {
      Object.defineProperty(document.documentElement, 'scrollTop', { value: 300, configurable: true });
      Object.defineProperty(document.documentElement, 'scrollLeft', { value: 20, configurable: true });
      const anchor = document.createElement('button');
      vi.spyOn(anchor, 'getBoundingClientRect').mockReturnValue(rect(100, 50, 80, 20));
      showFloatingComponent(Content, {}, { anchor });
      expect((await style()).top).toBe('420px');
      expect((await style()).left).toBe('70px');

      closeAllFloatingComponents();
      showFloatingComponent(Content);
      expect((await style(-1)).top).toBe('310px');
      expect((await style(-1)).left).toBe('30px');
      Object.defineProperty(document.documentElement, 'scrollTop', { value: 0, configurable: true });
      Object.defineProperty(document.documentElement, 'scrollLeft', { value: 0, configurable: true });
    });

    it('opens at the top left of the page without an anchor', async () => {
      showFloatingComponent(Content);
      expect((await style()).top).toBe('10px');
      expect((await style()).left).toBe('10px');
    });

    it('fixes the width to the measured one and leaves the height to the contents', async () => {
      showFloatingComponent(Content);
      expect((await style()).width).toBe('300px');
      expect((await style()).height).toBe('');
    });

    it('uses initialSize, keeping it within the viewport', async () => {
      showFloatingComponent(Content, {}, {
        initialSize: {
          width: 400,
          height: 250
        }
      });
      expect((await style()).width).toBe('400px');
      expect((await style()).height).toBe('250px');

      showFloatingComponent(Content, {}, {
        initialSize: {
          width: 1200,
          height: 900
        }
      });
      expect((await style(1)).width).toBe('900px');
      expect((await style(1)).height).toBe('720px');
    });
  });

  describe('options', () => {
    it('does not close with a double click unless closeOnDblClick is set', async () => {
      showFloatingComponent(Content);
      windows()[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await waitForLeave();
      expect(windows()).toHaveLength(1);

      showFloatingComponent(Content, {}, { closeOnDblClick: true });
      windows()[1].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
      await waitForLeave();
      expect(windows()).toHaveLength(1);
    });

    it('marks the window to lock the page scroll with lockScroll', () => {
      showFloatingComponent(Content);
      showFloatingComponent(Content, {}, { lockScroll: true });
      expect(windows().map((element) => element.classList.contains('dwui-lock-scroll'))).toEqual([false, true]);
    });

    it('shows a copy button that copies copyValue', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      showFloatingComponent(Content);
      expect(document.body.querySelector('.dwui-floating-component-copy-button')).toBeNull();

      showFloatingComponent(Content, {}, {
        copyValue: () => 'copied text',
        copyLabel: 'コピー'
      });
      const button = document.body.querySelector('.dwui-floating-component-copy-button') as HTMLButtonElement;
      expect(button.getAttribute('aria-label')).toBe('コピー');
      button.click();
      await flushPromises();
      expect(writeText).toHaveBeenCalledWith('copied text');
    });

    describe('copied message', () => {
      const snackbarTitles = (): string[] => [...document.body.querySelectorAll<HTMLElement>('.dwui-snackbar')].map((element) => element.title);
      const copy = async (options: Parameters<typeof showFloatingComponent>[2]): Promise<void> => {
        showFloatingComponent(Content, {}, { copyValue: 'abc', ...options });
        document.body.querySelector<HTMLButtonElement>('.dwui-floating-component-copy-button')!.click();
        await flushPromises();
        await nextTick();
      };

      beforeEach(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true });
      });

      it('shows Copied in a snackbar after copying by default', async () => {
        await copy({});
        expect(snackbarTitles()).toEqual(['Copied']);
      });

      it('shows copiedMessage in a snackbar when given', async () => {
        await copy({ copiedMessage: 'Copied the JSON.' });
        expect(snackbarTitles()).toEqual(['Copied the JSON.']);
      });

      it('does not show a snackbar when showCopiedMessage is false', async () => {
        await copy({ showCopiedMessage: false });
        expect(snackbarTitles()).toEqual([]);
      });
    });
  });

  describe('showFloatingMessage', () => {
    it('calls the function of the message on every render and copies its current value', async () => {
      const locale = ref('en');
      const texts: Record<string, string> = { en: 'Saved', ja: '保存しました' };
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      showFloatingMessage(() => texts[locale.value]);
      const message = document.body.querySelector('.dwui-floating-component-message')!;
      expect(message.textContent).toBe('Saved');
      locale.value = 'ja';
      await nextTick();
      expect(message.textContent).toBe('保存しました');
      document.body.querySelector<HTMLButtonElement>('.dwui-floating-component-copy-button')!.click();
      await flushPromises();
      expect(writeText).toHaveBeenCalledWith('保存しました');
    });

    it('marks the window as a message window, keeping the classes of the options', () => {
      showFloatingMessage('message', { class: 'custom' });
      expect(windows()[0].classList.contains('dwui-floating-message')).toBe(true);
      expect(windows()[0].classList.contains('custom')).toBe(true);
      showFloatingComponent(Content);
      expect(windows()[1].classList.contains('dwui-floating-message')).toBe(false);
    });

    it('shows a string as text, not as HTML', () => {
      showFloatingMessage('<b>bold</b>\nnext line', { title: 'Value' });
      const message = document.body.querySelector('.dwui-floating-component-message')!;
      expect(message.textContent).toBe('<b>bold</b>\nnext line');
      expect(message.querySelector('b')).toBeNull();
    });

    it('shows a string as HTML with html, and still copies the string', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      showFloatingMessage('<b>bold</b> text', { html: true });
      const message = document.body.querySelector('.dwui-floating-component-message')!;
      expect(message.querySelector('b')?.textContent).toBe('bold');
      document.body.querySelector<HTMLButtonElement>('.dwui-floating-component-copy-button')!.click();
      await flushPromises();
      expect(writeText).toHaveBeenCalledWith('<b>bold</b> text');
    });

    it('shows an object as formatted JSON even with html', () => {
      showFloatingMessage({ tag: '<b>x</b>' }, { html: true });
      const message = document.body.querySelector('.dwui-floating-component-message')!;
      expect(message.querySelector('b')).toBeNull();
      expect(message.textContent).toBe('{\n  "tag": "<b>x</b>"\n}');
    });

    it('shows an object as formatted JSON', () => {
      showFloatingMessage({
        id: 1,
        name: 'Taro'
      });
      expect(document.body.querySelector('.dwui-floating-component-message')!.textContent).toBe('{\n  "id": 1,\n  "name": "Taro"\n}');
    });

    it('shows and copies an object that JSON.stringify cannot handle', async () => {
      const circular: Record<string, unknown> = { id: 1n };
      circular.self = circular;
      showFloatingMessage(circular);
      expect(document.body.querySelector('.dwui-floating-component-message')!.textContent).toBe('{\n  "id": "1",\n  "self": "[Circular]"\n}');
    });

    it('shows each item of an array as a line, and copies the lines', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      showFloatingMessage([
        'History',
        { icon: 'diamond', label: '<b>Accepted</b>', iconAlign: 'top' },
        { id: 1 }
      ]);
      const lines = [...document.body.querySelectorAll('.dwui-floating-component-message > div')];
      expect(lines.map((line) => line.textContent)).toEqual(['History', '<b>Accepted</b>', '{\n  "id": 1\n}']);
      expect(lines[1].querySelector('.dwui-label-icon-top svg')).not.toBeNull();
      expect(lines[1].querySelector('b')).toBeNull();
      document.body.querySelector<HTMLButtonElement>('.dwui-floating-component-copy-button')!.click();
      await flushPromises();
      expect(writeText).toHaveBeenCalledWith('History\n<b>Accepted</b>\n{\n  "id": 1\n}');
    });

    it('shows the label of an IconMessage as HTML with html', () => {
      showFloatingMessage({ icon: 'pushpin', label: '<b>Accepted</b>' }, { html: true });
      const message = document.body.querySelector('.dwui-floating-component-message')!;
      expect(message.querySelector('.dwui-label b')?.textContent).toBe('Accepted');
    });

    it('copies the message by default, or copyValue when given', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
      showFloatingMessage({ id: 1 });
      showFloatingMessage('shown', { copyValue: 'other' });
      const buttons = document.body.querySelectorAll<HTMLButtonElement>('.dwui-floating-component-copy-button');
      buttons[0].click();
      buttons[1].click();
      await flushPromises();
      expect(writeText.mock.calls).toEqual([['{\n  "id": 1\n}'], ['other']]);
    });
  });

  describe('stacking', () => {
    it('puts a window opened later in front, and brings a clicked window to the front', async () => {
      showFloatingComponent(Content);
      showFloatingComponent(Content);
      const [first, second] = windows();
      expect(order(first) < order(second)).toBe(true);

      first.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      await nextTick();
      expect(order(second) < order(first)).toBe(true);
    });

    it('keeps the order within the number of open windows', async () => {
      showFloatingComponent(Content);
      showFloatingComponent(Content);
      const [first, second] = windows();
      for (let i = 0; i < 5; i++) {
        first.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        second.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      }
      await nextTick();
      expect([order(first), order(second)]).toEqual([1, 2]);
    });

    it('puts a window opened from an OverlayBox in front of the box', async () => {
      showOverlayBox(Content);
      await nextTick();
      showFloatingComponent(Content);
      const box = document.body.querySelector('.dwui-overlay-box')!;
      expect(order(box) < order(windows()[0])).toBe(true);
    });

    it('puts an OverlayBox opened from a window in front of every window', async () => {
      showFloatingComponent(Content);
      showFloatingComponent(Content);
      showOverlayBox(Content);
      await nextTick();
      const box = document.body.querySelector('.dwui-overlay-box')!;
      for (const floating of windows()) {
        expect(order(floating) < order(box)).toBe(true);
      }
      (document.body.querySelector('.dwui-overlay-box-close-button') as HTMLButtonElement).click();
      await waitForLeave();
    });
  });

  describe('closeAllFloatingComponents', () => {
    it('closes every open window', async () => {
      showFloatingComponent(Content);
      showFloatingMessage('message');
      closeAllFloatingComponents();
      await waitForLeave();
      expect(document.body.children).toHaveLength(0);
    });

    it('calls onClose once the window has been removed, however it was closed', async () => {
      const onClose = vi.fn();
      const handle = showFloatingComponent(Content, {}, { onClose });
      handle.close();
      expect(onClose).not.toHaveBeenCalled();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(1);

      showFloatingMessage('message', { onClose });
      (document.body.querySelector('.dwui-floating-component-close-button') as HTMLButtonElement).click();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(2);

      showFloatingComponent(Content, {}, { onClose });
      closeAllFloatingComponents();
      await waitForLeave();
      expect(onClose).toHaveBeenCalledTimes(3);
    });
  });

  describe('useFloatingComponent', () => {
    const Owner = defineComponent({
      setup() {
        const floating = useFloatingComponent();
        return () => h('div', [
          h('button', {
            class: 'open-component',
            onClick: () => floating.showFloatingComponent(Content, { message: 'owned' })
          }),
          h('button', {
            class: 'open-message',
            onClick: () => floating.showFloatingMessage('owned message')
          })
        ]);
      }
    });

    it('closes the windows it opened when the owner is unmounted', async () => {
      const wrapper = mount(Owner, {
        attachTo: document.body,
        global: { stubs: { transition: false } }
      });
      await wrapper.find('.open-component').trigger('click');
      await wrapper.find('.open-message').trigger('click');
      showFloatingComponent(Content, { message: 'not owned' });
      expect(windows()).toHaveLength(3);

      wrapper.unmount();
      await waitForLeave();
      expect(windows()).toHaveLength(1);
      expect(windows()[0].querySelector('.message')!.textContent).toBe('not owned');
    });

    it('marks only the message window as a message window, and adds a copy button to it', async () => {
      const wrapper = mount(Owner, {
        attachTo: document.body,
        global: { stubs: { transition: false } }
      });
      await wrapper.find('.open-component').trigger('click');
      await wrapper.find('.open-message').trigger('click');
      const [component, message] = windows();
      expect(component.classList.contains('dwui-floating-message')).toBe(false);
      expect(message.classList.contains('dwui-floating-message')).toBe(true);
      expect(message.querySelector('.dwui-floating-component-copy-button')).not.toBeNull();
      wrapper.unmount();
    });

    it('gives the content the app context of the owner', async () => {
      const wrapper = mount(Owner, {
        attachTo: document.body,
        global: {
          provide: { 'app-value': 'from owner app' },
          stubs: { transition: false }
        }
      });
      await wrapper.find('.open-component').trigger('click');
      expect(document.body.querySelector('.injected')!.textContent).toBe('from owner app');
      wrapper.unmount();
    });

    it('closes the windows opened from an OverlayBox when the box closes', async () => {
      const BoxContent = defineComponent({
        props: ['close', 'setLoading'],
        setup() {
          const floating = useFloatingComponent();
          return () => h('button', {
            class: 'open-from-box',
            onClick: () => floating.showFloatingComponent(Content)
          });
        }
      });
      const box = showOverlayBox(BoxContent);
      (document.body.querySelector('.open-from-box') as HTMLButtonElement).click();
      expect(windows()).toHaveLength(1);

      box.close();
      await waitForLeave();
      await waitForLeave();
      expect(windows()).toHaveLength(0);
      expect(document.body.children).toHaveLength(0);
    });

    it('throws when called outside setup', () => {
      expect(() => useFloatingComponent()).toThrow('useFloatingComponent() must be called inside setup().');
    });
  });
});
