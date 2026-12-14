import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { mount } from '@vue/test-utils';
import ScreenLoading from '@/screen-loading.vue';
import { showScreenLoading } from '@/helpers/screen-loading';

// happy-dom の <dialog> はモーダル表示を持たないため、showModal / close を open 属性の切り替えとして振る舞わせる
const installDialog = () => {
  const showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  const close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
  HTMLDialogElement.prototype.showModal = showModal;
  HTMLDialogElement.prototype.close = close;
  return { showModal, close };
};

describe('ScreenLoading', () => {
  let dialog: ReturnType<typeof installDialog>;
  beforeEach(() => {
    dialog = installDialog();
    document.body.innerHTML = '';
  });

  it('opens the dialog as a modal when mounted loading', () => {
    const wrapper = mount(ScreenLoading, { props: { loading: true } });
    expect(wrapper.element.tagName).toBe('DIALOG');
    expect(wrapper.classes()).toEqual(['dwui-screen-loading']);
    expect(wrapper.attributes('closedby')).toBe('none');
    expect(wrapper.find('.dwui-screen-loading-spinner').exists()).toBe(true);
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    expect(wrapper.attributes('open')).toBeDefined();
  });

  it('does not open while loading is false, and opens once it becomes true', async () => {
    const wrapper = mount(ScreenLoading, { props: { loading: false } });
    expect(dialog.showModal).not.toHaveBeenCalled();
    await wrapper.setProps({ loading: true });
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
    await wrapper.setProps({ loading: true });
    expect(dialog.showModal).toHaveBeenCalledTimes(1);
  });

  it('closes the dialog when loading becomes false and when unmounted', async () => {
    const wrapper = mount(ScreenLoading, { props: { loading: true } });
    // マウント時の開き直しによる close は数えない
    dialog.close.mockClear();
    await wrapper.setProps({ loading: false });
    expect(dialog.close).toHaveBeenCalledTimes(1);
    expect(wrapper.attributes('open')).toBeUndefined();

    await wrapper.setProps({ loading: true });
    wrapper.unmount();
    expect(dialog.close).toHaveBeenCalledTimes(2);
  });

  it('stays open and emits nothing when the Esc key requests to close', () => {
    const wrapper = mount(ScreenLoading, { props: { loading: true } });
    // マウント時の開き直しによる close は数えない
    dialog.close.mockClear();
    const event = new Event('cancel', { cancelable: true });
    wrapper.element.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(wrapper.emitted()).toEqual({});
    expect(dialog.close).not.toHaveBeenCalled();
    expect(wrapper.attributes('open')).toBeDefined();
  });

  it('passes attributes through to the dialog', () => {
    const wrapper = mount(ScreenLoading, {
      props: { loading: false },
      attrs: { class: 'app-loading', 'aria-label': 'Loading' }
    });
    expect(wrapper.classes()).toEqual(['dwui-screen-loading', 'app-loading']);
    expect(wrapper.attributes('aria-label')).toBe('Loading');
  });

  describe('ssr', () => {
    const render = (props: { loading: boolean; ssr?: boolean; }): Promise<string> => {
      return renderToString(createSSRApp({ render: () => h(ScreenLoading, props) }));
    };

    it('renders the dialog open on the server while loading, unless ssr is false', async () => {
      expect(await render({ loading: true })).toMatch(/<dialog[^>]* open[ >]/);
      expect(await render({ loading: true, ssr: false })).not.toMatch(/<dialog[^>]* open[ >]/);
      expect(await render({ loading: false })).not.toMatch(/<dialog[^>]* open[ >]/);
    });

    it('closes the dialog opened by the attribute and opens it again as a modal when mounted', () => {
      const wrapper = mount(ScreenLoading, { props: { loading: true } });
      expect(dialog.close).toHaveBeenCalledTimes(1);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);
      expect(dialog.close.mock.invocationCallOrder[0]).toBeLessThan(dialog.showModal.mock.invocationCallOrder[0]);
      expect(wrapper.attributes('open')).toBeDefined();
    });

    it('closes when loading becomes false, and opens again as a modal', async () => {
      const wrapper = mount(ScreenLoading, { props: { loading: true } });
      await wrapper.setProps({ loading: false });
      expect(wrapper.attributes('open')).toBeUndefined();
      await wrapper.setProps({ loading: true });
      expect(dialog.showModal).toHaveBeenCalledTimes(2);
      expect(wrapper.attributes('open')).toBeDefined();
    });
  });

  describe('showScreenLoading', () => {
    it('renders the loading at the end of body and removes it on close', () => {
      const handle = showScreenLoading();
      // マウント時の開き直しによる close は数えない
      dialog.close.mockClear();
      const rendered = document.body.querySelector('dialog.dwui-screen-loading');
      expect(rendered).not.toBeNull();
      expect(rendered!.parentElement!.parentElement).toBe(document.body);
      expect(dialog.showModal).toHaveBeenCalledTimes(1);

      handle.close();
      expect(dialog.close).toHaveBeenCalledTimes(1);
      expect(document.body.querySelector('dialog')).toBeNull();
      expect(document.body.children.length).toBe(0);

      // 2回閉じても何も起きない
      handle.close();
      expect(dialog.close).toHaveBeenCalledTimes(1);
    });

    it('adds the classes and styles of the options to the dialog', () => {
      const handle = showScreenLoading({ class: 'app-loading', style: 'z-index: 9' });
      const rendered = document.body.querySelector('dialog.dwui-screen-loading')!;
      expect(rendered.classList.contains('app-loading')).toBe(true);
      expect(rendered.getAttribute('style')).toContain('z-index: 9');
      handle.close();
    });

    it('keeps the loading when the Esc key requests to close', () => {
      showScreenLoading();
      // マウント時の開き直しによる close は数えない
      dialog.close.mockClear();
      const rendered = document.body.querySelector('dialog.dwui-screen-loading')!;
      rendered.dispatchEvent(new Event('cancel', { cancelable: true }));
      expect(document.body.querySelector('dialog')).toBe(rendered);
      expect(dialog.close).not.toHaveBeenCalled();
    });
  });
});
