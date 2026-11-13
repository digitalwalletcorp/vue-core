import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createApp, defineComponent, getCurrentInstance, h, inject, nextTick } from 'vue';
import type { App, VNode } from 'vue';
import { showFloatingComponent } from '@/helpers/floating-component';
import { showModalDialog } from '@/helpers/modal-dialog';
import { showOverlayBox } from '@/helpers/overlay-box';
import { showScreenLoading } from '@/helpers/screen-loading';
import { closeAllSnackbars, showSnackbar } from '@/helpers/snackbar';
import { VueCore, vueCoreOptionsKey } from '@/helpers/vue-core-options';

const APP_VALUE = 'app-value';

/** 描画中のコンポーネントが属するアプリの provide を読む。アプリに属していなければ none を返す */
const readAppValue = (): string => {
  return getCurrentInstance()?.appContext.app?._context.provides[APP_VALUE] ?? 'none';
};

const Content = defineComponent({
  setup() {
    const injected = inject<string>(APP_VALUE, 'none');
    return () => h('span', { class: 'injected' }, injected);
  }
});

const findInjected = (): string | undefined => document.body.querySelector('.injected')?.textContent;

/** body の末尾に描画された部品が属するアプリを返す。render() が描画先の要素に残す vnode から読む */
const findMountedApp = (): App | null | undefined => {
  return (document.body.lastElementChild as Element & { _vnode?: VNode })._vnode?.appContext?.app;
};

describe('vue-core-options', () => {
  beforeEach(() => {
    // happy-dom の <dialog> はモーダル表示を持たないため、showModal / close を open 属性の切り替えとして振る舞わせる
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });
    closeAllSnackbars();
    document.body.innerHTML = '';
  });

  describe('VueCore', () => {
    // 登録前の動作を確かめるため、このテストは app.use(VueCore) を呼ぶテストより前に置く
    it('renders the dialog outside any app when the plugin is not installed', async () => {
      const result = showModalDialog(() => readAppValue());
      expect(document.body.querySelector('.dwui-modal-dialog-body')!.textContent).toContain('none');
      document.body.querySelector<HTMLButtonElement>('.dwui-modal-dialog-button-ok')!.click();
      await result;
    });

    it('provides the options to the app', () => {
      const app = createApp({});
      const options = { dataTable: { sortMode: 'page' as const } };
      app.use(VueCore, options);
      expect(app._context.provides[vueCoreOptionsKey as symbol]).toBe(options);
    });

    it('provides empty options when no options are passed', () => {
      const app = createApp({});
      app.use(VueCore);
      expect(app._context.provides[vueCoreOptionsKey as symbol]).toEqual({});
    });

    describe('after the plugin is installed', () => {
      let app: App;

      beforeEach(() => {
        app = createApp({});
        app.provide(APP_VALUE, 'from app');
        app.use(VueCore);
      });

      it('lets the message function of a dialog use the app', async () => {
        const result = showModalDialog(() => readAppValue());
        expect(document.body.querySelector('.dwui-modal-dialog-body')!.textContent).toContain('from app');
        document.body.querySelector<HTMLButtonElement>('.dwui-modal-dialog-button-ok')!.click();
        await result;
      });

      it('gives the icon of a dialog what the app provides', async () => {
        const result = showModalDialog('Saved', { icon: Content });
        expect(findInjected()).toBe('from app');
        document.body.querySelector<HTMLButtonElement>('.dwui-modal-dialog-button-ok')!.click();
        await result;
      });

      it('prefers the appContext passed to the dialog', async () => {
        const other = createApp({});
        other.provide(APP_VALUE, 'from other');
        const result = showModalDialog('Saved', { icon: Content, appContext: other._context });
        expect(findInjected()).toBe('from other');
        document.body.querySelector<HTMLButtonElement>('.dwui-modal-dialog-button-ok')!.click();
        await result;
      });

      it('gives the content of an overlay box what the app provides', async () => {
        const handle = showOverlayBox(Content);
        await nextTick();
        expect(findInjected()).toBe('from app');
        handle.close();
      });

      it('gives the content of a floating component what the app provides', async () => {
        const handle = showFloatingComponent(Content);
        await nextTick();
        expect(findInjected()).toBe('from app');
        handle.close();
      });

      it('renders the snackbars in the app', () => {
        showSnackbar('Saved');
        expect(findMountedApp()).toBe(app);
      });

      it('renders the screen loading in the app', () => {
        const handle = showScreenLoading();
        expect(findMountedApp()).toBe(app);
        handle.close();
      });
    });
  });
});
