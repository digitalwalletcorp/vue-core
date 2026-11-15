import { describe, it, expect, afterEach } from 'vitest';
import { createApp, nextTick } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import CopyButton from '@/copy-button.vue';
import DataTable from '@/data-table.vue';
import PageTitle from '@/page-title.vue';
import TabContent from '@/tab-content.vue';
import TabGroup from '@/tab-group.vue';
import { headersToCsvColumns } from '@/helpers/data-table';
import { showFloatingMessage } from '@/helpers/floating-component';
import { showConfirmationDialog } from '@/helpers/modal-dialog';
import { showSnackbar } from '@/helpers/snackbar';
import { VueCore, vueCoreOptionsKey } from '@/helpers/vue-core-options';

const i18n = createI18n({
  legacy: false,
  locale: 'ja',
  fallbackLocale: 'en',
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    ja: {
      item: {
        id: '番号',
        name: '氏名',
        member: '会員'
      },
      message: {
        saved: '保存しました',
        confirm: '{0} を更新しますか？'
      },
      dwui: {
        'modal-dialog': { yes: 'はい' },
        snackbar: { 'clear-all': 'すべて消去' },
        'copy-button': { copy: 'コピー' },
        'data-table': {
          'total-count': '総件数',
          'total-unit': '件',
          'no-data': 'データがありません'
        }
      }
    },
    en: {
      item: {
        id: 'ID',
        name: 'Name',
        member: 'Member'
      },
      message: {
        saved: 'Saved',
        confirm: 'Update {0} ?'
      }
    }
  }
});

// body に描画する部品は、VueCore を登録したアプリの翻訳を使う
createApp({}).use(i18n).use(VueCore);

describe('translation with vue-i18n of the application', () => {
  enableAutoUnmount(afterEach);

  afterEach(() => {
    i18n.global.locale.value = 'ja';
  });

  describe('components rendered into body', () => {
    it('translates the message and the buttons of showConfirmationDialog', async () => {
      const result = showConfirmationDialog({ code: 'message.confirm', bind: ['item.name'] });
      const dialog = document.body.querySelector('.dwui-modal-dialog')!;
      expect(dialog.querySelector('.dwui-modal-dialog-body p')!.textContent).toBe('氏名 を更新しますか？');
      expect(dialog.querySelector('.dwui-modal-dialog-button-yes')!.textContent!.trim()).toBe('はい');
      expect(dialog.querySelector('.dwui-modal-dialog-button-no')!.textContent!.trim()).toBe('NO');
      i18n.global.locale.value = 'en';
      await nextTick();
      expect(dialog.querySelector('.dwui-modal-dialog-body p')!.textContent).toBe('Update Name ?');
      dialog.querySelector<HTMLElement>('.dwui-modal-dialog-button-no')!.click();
      await expect(result).resolves.toBe('no');
    });

    it('translates the message, the title and the clear button of showSnackbar', async () => {
      const handle = showSnackbar('message.saved', {
        title: 'item.member',
        clearable: true
      });
      await nextTick();
      const snackbar = document.body.querySelector('.dwui-snackbar')!;
      expect(snackbar.querySelector('.dwui-snackbar-message')!.textContent!.trim()).toBe('保存しました');
      expect(snackbar.querySelector('.dwui-snackbar-title')!.textContent!.trim()).toBe('会員');
      expect(document.body.querySelector('.dwui-snackbar-clear-button')!.getAttribute('aria-label')).toBe('すべて消去');
      handle.close();
    });

    it('translates the message of showFloatingMessage, and copies the translated text', async () => {
      const handle = showFloatingMessage('message.saved', { title: 'item.member' });
      await nextTick();
      const floating = document.body.querySelector('.dwui-floating-component')!;
      expect(floating.querySelector('.dwui-floating-component-message')!.textContent).toBe('保存しました');
      expect(floating.querySelector('.dwui-movable-window-title')!.textContent!.trim()).toBe('会員');
      expect(floating.querySelector('.dwui-floating-component-copy-button')!.getAttribute('aria-label')).toBe('Copy');
      handle.close();
    });
  });

  describe('functions outside of components', () => {
    it('translates the column names of CSV', () => {
      expect(headersToCsvColumns([
        { id: 'id', label: 'item.id', csv: true },
        { id: 'name', label: 'Full name', csv: [{ label: 'item.name' }] }
      ])).toEqual(['番号', '氏名']);
    });
  });

  describe('components in the application', () => {
    const global = { plugins: [i18n] };

    it('translates the title of PageTitle, and follows the locale', async () => {
      const wrapper = mount(PageTitle, {
        props: { title: 'item.member' },
        global
      });
      expect(wrapper.text()).toBe('会員');
      i18n.global.locale.value = 'en';
      await nextTick();
      expect(wrapper.text()).toBe('Member');
    });

    it('translates the labels of TabContent', () => {
      const wrapper = mount({
        components: { TabGroup, TabContent },
        template: `
          <TabGroup>
            <TabContent tab-id="a" label="item.member">A</TabContent>
            <TabContent tab-id="b" label="History">B</TabContent>
          </TabGroup>
        `
      }, { global });
      expect(wrapper.findAll('.dwui-tab-item').map(item => item.text())).toEqual(['会員', 'History']);
    });

    it('uses the translation of the application for the reading name of CopyButton', () => {
      const wrapper = mount(CopyButton, {
        props: { value: 'text' },
        global
      });
      expect(wrapper.attributes('aria-label')).toBe('コピー');
    });

    it('takes the texts of DataTable from props, the application options, the translation and the English default in this order', () => {
      const wrapper = mount(DataTable, {
        props: {
          dataList: [],
          headers: [{ id: 'id', label: 'item.id' }, { id: 'name', label: { code: 'item.name' } }],
          totalCount: 0,
          labels: { totalCount: 'Count' }
        },
        global: {
          plugins: [i18n],
          provide: {
            [vueCoreOptionsKey as symbol]: {
              dataTable: {
                labels: {
                  totalCount: 'App count',
                  totalUnit: 'rows'
                }
              }
            }
          }
        }
      });
      expect(wrapper.findAll('thead th').map(th => th.text())).toEqual(['番号', '氏名']);
      expect(wrapper.find('[data-test-total-count]').text()).toBe('Count0rows');
      expect(wrapper.find('.dwui-data-table-no-data td').text()).toBe('データがありません');
      expect(wrapper.find('[data-test-download-page]').attributes('title')).toBe('Download this page');
    });
  });
});
