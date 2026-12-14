import { describe, it, expect, expectTypeOf, beforeEach, afterEach } from 'vitest';
import { createApp, defineComponent, h, inject, nextTick, ref } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import { SvgDiamond, SvgRoundPushpin } from '@digitalwalletcorp/vue-svg-icons';
import { createI18n } from 'vue-i18n';
import ModalDialog from '@/modal-dialog.vue';
import { showConfirmationDialog, showErrorDialog, showInformationDialog, showModalDialog, showWarningDialog } from '@/helpers/modal-dialog';
import type { ModalDialogResult, ModalDialogType } from '@/helpers/modal-dialog';

const findDialog = (): HTMLDialogElement => document.body.querySelector<HTMLDialogElement>('.dwui-modal-dialog')!;
const findButton = (name: string): HTMLButtonElement => document.body.querySelector<HTMLButtonElement>(`.dwui-modal-dialog-button-${name}`)!;

const pressEscape = (): void => {
  findDialog().dispatchEvent(new Event('cancel', { cancelable: true }));
};

const pressArrow = (key: 'ArrowLeft' | 'ArrowRight'): void => {
  (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', {
    key,
    bubbles: true
  }));
};

describe('ModalDialog', () => {
  enableAutoUnmount(afterEach);

  beforeEach(() => {
    document.body.innerHTML = '';
  });

  const mountDialog = (props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) => {
    return mount(ModalDialog, {
      props: {
        open: true,
        ...props
      },
      slots,
      attachTo: document.body
    });
  };

  describe('rendering', () => {
    it('opens the dialog as a modal when open is true', () => {
      mountDialog({ message: 'Saved' });
      expect(findDialog().open).toBe(true);
    });

    it('keeps the dialog closed while open is false', () => {
      mountDialog({
        open: false,
        message: 'Saved'
      });
      expect(findDialog().open).toBe(false);
    });

    it('opens and closes the dialog when open changes', async () => {
      const wrapper = mountDialog({
        open: false,
        message: 'Saved'
      });
      await wrapper.setProps({ open: true });
      expect(findDialog().open).toBe(true);
      await wrapper.setProps({ open: false });
      expect(findDialog().open).toBe(false);
    });

    it('sets the class of the type and shows OK for info by default', () => {
      mountDialog({ message: 'Saved' });
      expect(findDialog().classList).toContain('dwui-modal-dialog-info');
      const buttons = [...document.body.querySelectorAll('.dwui-modal-dialog-button')].map((element) => element.textContent!.trim());
      expect(buttons).toEqual(['OK']);
    });

    it('shows Yes and No for confirm', () => {
      mountDialog({
        type: 'confirm',
        message: 'Delete?'
      });
      expect(findDialog().classList).toContain('dwui-modal-dialog-confirm');
      const buttons = [...document.body.querySelectorAll('.dwui-modal-dialog-button')].map((element) => element.textContent!.trim());
      expect(buttons).toEqual(['YES', 'NO']);
    });

    it('uses the given button labels', () => {
      const wrapper = mountDialog({
        type: 'confirm',
        yesLabel: 'はい',
        noLabel: 'いいえ'
      });
      expect(wrapper.find('.dwui-modal-dialog-button-yes').text()).toBe('はい');
      expect(wrapper.find('.dwui-modal-dialog-button-no').text()).toBe('いいえ');
    });

    it('shows the given buttons from left to right', () => {
      mountDialog({
        type: 'warn',
        buttons: ['yes', 'no', 'cancel'],
        cancelLabel: 'キャンセル'
      });
      const buttons = [...document.body.querySelectorAll('.dwui-modal-dialog-button')];
      expect(buttons.map((element) => element.textContent!.trim())).toEqual(['YES', 'NO', 'キャンセル']);
      expect(buttons[2].classList).toContain('dwui-modal-dialog-button-cancel');
    });

    it('labels the dialog by the title and describes it by the body', () => {
      const wrapper = mountDialog({
        title: 'Notice',
        message: 'Saved'
      });
      const title = wrapper.find('.dwui-modal-dialog-title');
      expect(title.text()).toBe('Notice');
      expect(findDialog().getAttribute('aria-labelledby')).toBe(title.attributes('id'));
      expect(findDialog().getAttribute('aria-describedby')).toBe(wrapper.find('.dwui-modal-dialog-body').attributes('id'));
    });

    it('leaves out the title when it is not given', () => {
      const wrapper = mountDialog({ message: 'Saved' });
      expect(wrapper.find('.dwui-modal-dialog-title').exists()).toBe(false);
      expect(findDialog().hasAttribute('aria-labelledby')).toBe(false);
    });

    it('shows each message as a paragraph of text', () => {
      const wrapper = mountDialog({ message: ['first <b>line</b>', 'second'] });
      const paragraphs = wrapper.findAll('.dwui-modal-dialog-body p');
      expect(paragraphs.map((paragraph) => paragraph.text())).toEqual(['first <b>line</b>', 'second']);
      expect(wrapper.find('.dwui-modal-dialog-body b').exists()).toBe(false);
    });

    it('shows an object as formatted text in a pre, even with html', () => {
      const wrapper = mountDialog({ message: ['Failed', { code: 'E001', detail: '<b>x</b>' }], html: true });
      expect(wrapper.find('.dwui-modal-dialog-body p').text()).toBe('Failed');
      expect(wrapper.find('.dwui-modal-dialog-body pre').text()).toBe('{\n  "code": "E001",\n  "detail": "<b>x</b>"\n}');
      expect(wrapper.find('.dwui-modal-dialog-body b').exists()).toBe(false);
    });

    it('shows an IconMessage as a paragraph of the icon and the label', () => {
      const wrapper = mountDialog({
        message: [
          'Profiles',
          { icon: 'diamond', label: 'Section1', iconColor: '#f09536', iconAlign: 'top' },
          { icon: 'round-pushpin', label: { code: 'key' } }
        ]
      });
      const paragraphs = wrapper.findAll('.dwui-modal-dialog-body p');
      expect(paragraphs.map((paragraph) => paragraph.text())).toEqual(['Profiles', 'Section1', 'key']);
      const diamond = wrapper.findComponent(SvgDiamond);
      expect(diamond.props('variant')).toBe('small');
      expect(diamond.props('color')).toBe('#f09536');
      expect(paragraphs[1].find('.dwui-label-icon').classes()).toContain('dwui-label-icon-top');
      expect(paragraphs[2].findComponent(SvgRoundPushpin).exists()).toBe(true);
      expect(paragraphs[2].find('.dwui-label-icon').classes()).toContain('dwui-label-icon-middle');
      expect(wrapper.find('.dwui-modal-dialog-body pre').exists()).toBe(false);
    });

    it('shows a number label, and shows only the label when the icon is unknown', () => {
      const wrapper = mountDialog({ message: [{ icon: 'diamond', label: 123456 }, { icon: 'diamon', label: 'typo' }] });
      const paragraphs = wrapper.findAll('.dwui-modal-dialog-body p');
      expect(paragraphs.map((paragraph) => paragraph.text())).toEqual(['123456', 'typo']);
      expect(paragraphs[0].find('.dwui-icon svg').exists()).toBe(true);
      expect(paragraphs[1].find('.dwui-icon').exists()).toBe(false);
      expect(wrapper.find('.dwui-modal-dialog-body pre').exists()).toBe(false);
    });

    it('shows the label of an IconMessage as HTML only with html', () => {
      const message = { icon: 'diamond', label: '<b>MemberStatus</b> is suspended' };
      expect(mountDialog({ message: [message] }).find('.dwui-modal-dialog-body b').exists()).toBe(false);
      document.body.innerHTML = '';
      const wrapper = mountDialog({ message: [message], html: true });
      expect(wrapper.find('.dwui-modal-dialog-body .dwui-label b').text()).toBe('MemberStatus');
    });

    it('shows an Error as its name and message', () => {
      const wrapper = mountDialog({ message: new Error('boom') });
      expect(wrapper.find('.dwui-modal-dialog-body pre').text()).toBe('Error: boom');
    });

    it('calls the functions of the title, the messages and the button labels on every render', async () => {
      const locale = ref('en');
      const texts: Record<string, Record<string, string>> = {
        en: { title: 'Notice', message: 'Saved', ok: 'OK' },
        ja: { title: 'お知らせ', message: '保存しました', ok: '了解' }
      };
      const wrapper = mountDialog({
        title: () => texts[locale.value].title,
        message: [() => texts[locale.value].message, { status: 'E001' }],
        okLabel: () => texts[locale.value].ok
      });
      expect(wrapper.find('.dwui-modal-dialog-title').text()).toBe('Notice');
      expect(wrapper.find('.dwui-modal-dialog-body p').text()).toBe('Saved');
      expect(wrapper.find('.dwui-modal-dialog-body pre').text()).toBe('{\n  "status": "E001"\n}');
      expect(wrapper.find('.dwui-modal-dialog-button-ok').text()).toBe('OK');
      locale.value = 'ja';
      await nextTick();
      expect(wrapper.find('.dwui-modal-dialog-title').text()).toBe('お知らせ');
      expect(wrapper.find('.dwui-modal-dialog-body p').text()).toBe('保存しました');
      expect(wrapper.find('.dwui-modal-dialog-button-ok').text()).toBe('了解');
    });

    it('shows an object that has only code and bind as a paragraph of its code', () => {
      const wrapper = mountDialog({ message: [{ code: 'E001' }, { code: 'E002', bind: ['a'] }] });
      expect(wrapper.findAll('.dwui-modal-dialog-body p').map((paragraph) => paragraph.text())).toEqual(['E001', 'E002']);
      expect(wrapper.find('.dwui-modal-dialog-body pre').exists()).toBe(false);
    });

    it('shows an error of axios as a line of its request and message', () => {
      const error = Object.assign(new Error('Request failed with status code 404'), {
        name: 'AxiosError',
        isAxiosError: true,
        config: {
          method: 'get',
          url: '/api/users'
        },
        response: { status: 404 }
      });
      const wrapper = mountDialog({ message: error });
      expect(wrapper.find('.dwui-modal-dialog-body p').text()).toBe('[get] /api/users [404] Request failed with status code 404');
    });

    it('translates the title, the messages and the button labels with vue-i18n of the application', async () => {
      const i18n = createI18n({
        legacy: false,
        locale: 'ja',
        fallbackLocale: 'en',
        missingWarn: false,
        fallbackWarn: false,
        messages: {
          ja: {
            title: 'お知らせ',
            item: { name: '氏名' },
            message: { confirm: '{0} を更新しますか？' },
            dwui: {
              'modal-dialog': {
                yes: 'はい',
                no: 'いいえ'
              }
            }
          },
          en: {
            title: 'Notice',
            item: { name: 'Name' },
            message: { confirm: 'Update {0} ?' }
          }
        }
      });
      const wrapper = mount(ModalDialog, {
        props: {
          open: true,
          type: 'confirm',
          title: 'title',
          message: [{ code: 'message.confirm', bind: ['item.name'] }, 'Plain text', { code: 'E001', detail: 'x' }],
          noLabel: 'Back'
        },
        global: { plugins: [i18n] },
        attachTo: document.body
      });
      expect(wrapper.find('.dwui-modal-dialog-title').text()).toBe('お知らせ');
      expect(wrapper.findAll('.dwui-modal-dialog-body p').map((paragraph) => paragraph.text())).toEqual(['氏名 を更新しますか？', 'Plain text']);
      expect(wrapper.find('.dwui-modal-dialog-body pre').text()).toBe('{\n  "code": "E001",\n  "detail": "x"\n}');
      expect(wrapper.find('.dwui-modal-dialog-button-yes').text()).toBe('はい');
      expect(wrapper.find('.dwui-modal-dialog-button-no').text()).toBe('Back');
      i18n.global.locale.value = 'en';
      await nextTick();
      expect(wrapper.find('.dwui-modal-dialog-title').text()).toBe('Notice');
      expect(wrapper.find('.dwui-modal-dialog-body p').text()).toBe('Update Name ?');
      expect(wrapper.find('.dwui-modal-dialog-button-yes').text()).toBe('YES');
    });

    it('shows the title and the message as HTML with html', () => {
      const wrapper = mountDialog({
        title: '<i>Notice</i>',
        message: 'Update <span class="text-warn">W001</span> ?',
        html: true
      });
      expect(wrapper.find('.dwui-modal-dialog-title i').text()).toBe('Notice');
      expect(wrapper.find('.dwui-modal-dialog-body .text-warn').text()).toBe('W001');
    });

    it('shows the images below the message', () => {
      const wrapper = mountDialog({
        message: 'Update the image?',
        image: ['data:image/png;base64,AAAA', {
          src: '/img/new.png',
          alt: 'New image'
        }]
      });
      const images = wrapper.findAll('.dwui-modal-dialog-images img');
      expect(images.map((image) => image.attributes('src'))).toEqual(['data:image/png;base64,AAAA', '/img/new.png']);
      expect(images.map((image) => image.attributes('alt'))).toEqual(['', 'New image']);
    });

    it('shows the title of an image as its tooltip, and leaves the alt empty when it is not given', () => {
      const wrapper = mountDialog({
        image: ['/img/old.png', {
          src: '/img/new.png',
          title: 'new.png'
        }]
      });
      const images = wrapper.findAll('.dwui-modal-dialog-images img');
      expect(images.map((image) => image.attributes('title'))).toEqual([undefined, 'new.png']);
      expect(images.map((image) => image.attributes('alt'))).toEqual(['', '']);
    });

    it('takes a single image', () => {
      const wrapper = mountDialog({ image: '/img/new.png' });
      expect(wrapper.findAll('.dwui-modal-dialog-images img')).toHaveLength(1);
    });

    it('shows the icon of the type and replaces it with the icon slot', () => {
      const wrapper = mountDialog({ type: 'error' });
      expect(wrapper.find('.dwui-modal-dialog-icon svg').exists()).toBe(true);
      const replaced = mountDialog({}, { icon: () => h('i', { class: 'custom-icon' }) });
      expect(replaced.find('.dwui-modal-dialog-icon .custom-icon').exists()).toBe(true);
      expect(replaced.find('.dwui-modal-dialog-icon svg').exists()).toBe(false);
    });

    it('replaces the message and the images with the default slot', () => {
      const wrapper = mountDialog({
        message: 'Saved',
        image: '/img/new.png'
      }, { default: () => h('div', { class: 'custom-body' }, 'custom') });
      expect(wrapper.find('.dwui-modal-dialog-body .custom-body').exists()).toBe(true);
      expect(wrapper.find('.dwui-modal-dialog-body p').exists()).toBe(false);
      expect(wrapper.find('.dwui-modal-dialog-images').exists()).toBe(false);
    });

    it('adds the class and the style to the dialog', () => {
      const wrapper = mount(ModalDialog, {
        props: { open: true },
        attrs: {
          class: 'warning',
          style: 'width: 400px;'
        },
        attachTo: document.body
      });
      expect(wrapper.classes()).toContain('warning');
      expect(findDialog().style.width).toBe('400px');
    });
  });

  describe('closing', () => {
    it('emits close with the clicked button and sets open to false', async () => {
      const wrapper = mountDialog({ type: 'confirm' });
      findButton('yes').click();
      await nextTick();
      expect(wrapper.emitted('emit:close')).toEqual([['yes']]);
      expect(wrapper.emitted('update:open')).toEqual([[false]]);
      expect(findDialog().open).toBe(false);
    });

    it('emits close with cancel when the Cancel button is clicked', async () => {
      const wrapper = mountDialog({ buttons: ['ok', 'cancel'] });
      findButton('cancel').click();
      await nextTick();
      expect(wrapper.emitted('emit:close')).toEqual([['cancel']]);
    });

    it('emits close with cancel on Escape', async () => {
      const wrapper = mountDialog({ message: 'Saved' });
      pressEscape();
      await nextTick();
      expect(wrapper.emitted('emit:close')).toEqual([['cancel']]);
      expect(findDialog().open).toBe(false);
    });
  });

  describe('focus', () => {
    it('focuses No in a confirmation', () => {
      mountDialog({ type: 'confirm' });
      expect(document.activeElement).toBe(findButton('no'));
    });

    it('focuses OK in the other types', () => {
      mountDialog({ type: 'warn' });
      expect(document.activeElement).toBe(findButton('ok'));
    });

    it.each([
      [['yes', 'no', 'cancel'], 'cancel'],
      [['cancel', 'ok'], 'cancel'],
      [['no', 'yes'], 'no'],
      [['yes', 'ok'], 'yes']
    ] as const)('focuses the button that undoes the most among %j', (buttons, focused) => {
      mountDialog({ buttons: [...buttons] });
      expect(document.activeElement).toBe(findButton(focused));
    });

    it('focuses No when the dialog is opened later', async () => {
      const wrapper = mountDialog({
        open: false,
        type: 'confirm'
      });
      await wrapper.setProps({ open: true });
      expect(document.activeElement).toBe(findButton('no'));
    });

    it('moves the focus between the buttons with the arrow keys', () => {
      mountDialog({ type: 'confirm' });
      pressArrow('ArrowLeft');
      expect(document.activeElement).toBe(findButton('yes'));
      pressArrow('ArrowLeft');
      expect(document.activeElement).toBe(findButton('yes'));
      pressArrow('ArrowRight');
      expect(document.activeElement).toBe(findButton('no'));
      pressArrow('ArrowRight');
      expect(document.activeElement).toBe(findButton('no'));
    });
  });

  describe('showModalDialog', () => {
    it('opens a dialog at the end of body and resolves with the clicked button', async () => {
      const result = showModalDialog('Delete?', {
        type: 'confirm',
        title: 'Items'
      });
      const dialog = findDialog();
      expect(dialog.parentElement!.parentElement).toBe(document.body);
      expect(dialog.open).toBe(true);
      expect(dialog.querySelector('.dwui-modal-dialog-title')!.textContent).toBe('Items');
      findButton('no').click();
      await expect(result).resolves.toBe('no');
      expect(document.body.children).toHaveLength(0);
    });

    it('resolves with cancel on Escape', async () => {
      const result = showModalDialog('Saved');
      pressEscape();
      await expect(result).resolves.toBe('cancel');
      expect(document.body.children).toHaveLength(0);
    });

    it('gives the icon what the app provides when appContext is passed', async () => {
      const Icon = defineComponent({
        setup() {
          const injected = inject<string>('app-value', 'none');
          return () => h('span', { class: 'injected' }, injected);
        }
      });
      const app = createApp({});
      app.provide('app-value', 'from app');
      const result = showModalDialog('Saved', { icon: Icon, appContext: app._context });
      expect(findDialog().querySelector('.injected')!.textContent).toBe('from app');
      findButton('ok').click();
      await result;
    });

    it('passes the options to the dialog', async () => {
      const result = showModalDialog('Update <b>W001</b>?', {
        type: 'warn',
        html: true,
        image: '/img/new.png',
        buttons: ['ok', 'cancel'],
        okLabel: 'Close',
        cancelLabel: 'Back',
        class: 'warning',
        style: { width: '400px' }
      });
      const dialog = findDialog();
      expect(dialog.classList).toContain('dwui-modal-dialog-warn');
      expect(dialog.classList).toContain('warning');
      expect(dialog.style.width).toBe('400px');
      expect(dialog.querySelector('.dwui-modal-dialog-body b')!.textContent).toBe('W001');
      expect(dialog.querySelector('.dwui-modal-dialog-images img')!.getAttribute('src')).toBe('/img/new.png');
      expect(findButton('ok').textContent!.trim()).toBe('Close');
      expect(findButton('cancel').textContent!.trim()).toBe('Back');
      findButton('ok').click();
      await result;
    });

    it('shows the given component as the icon', async () => {
      const CustomIcon = defineComponent(() => () => h('i', { class: 'custom-icon' }));
      const result = showModalDialog('Saved', { icon: CustomIcon });
      expect(findDialog().querySelector('.dwui-modal-dialog-icon .custom-icon')).not.toBeNull();
      findButton('ok').click();
      await result;
    });
  });

  describe('dialogs of each type', () => {
    it.each([
      ['showInformationDialog', showInformationDialog, 'info', 'ok'],
      ['showConfirmationDialog', showConfirmationDialog, 'confirm', 'yes'],
      ['showWarningDialog', showWarningDialog, 'warn', 'ok'],
      ['showErrorDialog', showErrorDialog, 'error', 'ok']
    ] as const)('%s opens a dialog of %s', async (_name, show, type, button) => {
      const result = show('Message', { title: 'Title' });
      expect(findDialog().classList).toContain(`dwui-modal-dialog-${type}`);
      expect(findDialog().querySelector('.dwui-modal-dialog-title')!.textContent).toBe('Title');
      findButton(button).click();
      await expect(result).resolves.toBe(button);
    });
  });

  describe('result types', () => {
    // 型だけを検査する。ダイアログが開くので呼び出さない
    const checkTypes = async (type: ModalDialogType): Promise<void> => {
      expectTypeOf(await showInformationDialog('Message')).toEqualTypeOf<'ok' | 'cancel'>();
      expectTypeOf(await showConfirmationDialog('Message')).toEqualTypeOf<'yes' | 'no' | 'cancel'>();
      expectTypeOf(await showWarningDialog('Message')).toEqualTypeOf<'ok' | 'cancel'>();
      expectTypeOf(await showErrorDialog('Message')).toEqualTypeOf<'ok' | 'cancel'>();
      expectTypeOf(await showWarningDialog('Message', { buttons: ['yes', 'no'] })).toEqualTypeOf<'yes' | 'no' | 'cancel'>();
      expectTypeOf(await showConfirmationDialog('Message', { buttons: ['yes', 'no', 'cancel'] })).toEqualTypeOf<'yes' | 'no' | 'cancel'>();
      expectTypeOf(await showModalDialog('Message')).toEqualTypeOf<'ok' | 'cancel'>();
      expectTypeOf(await showModalDialog('Message', { type: 'confirm' })).toEqualTypeOf<'yes' | 'no' | 'cancel'>();
      expectTypeOf(await showModalDialog('Message', { type })).toEqualTypeOf<ModalDialogResult>();
      // @ts-expect-error buttons を指定しない警告のダイアログは Yes を返さない
      expect(await showWarningDialog('Message') === 'yes').toBe(false);
      // @ts-expect-error 確認のダイアログは OK を返さない
      expect(await showConfirmationDialog('Message') === 'ok').toBe(false);
    };

    it('narrows the result to the buttons of the dialog and cancel', () => {
      expectTypeOf(checkTypes).toBeFunction();
    });
  });
});
