import { describe, it, expect, afterEach } from 'vitest';
import { createApp, defineComponent, h, nextTick } from 'vue';
import type { App, AppContext } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import { createI18n } from 'vue-i18n';
import { isLabelCode, isLabelFunction, resolveLabel, resolveLibraryText, useLabelResolver } from '@/helpers/label';
import type { LabelText } from '@/helpers/label';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';

const createTestI18n = () => createI18n({
  legacy: false,
  locale: 'ja',
  fallbackLocale: 'en',
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    ja: {
      item: {
        search: '検索',
        amount: '金額'
      },
      message: {
        updated: '{0} を {1} に更新しました'
      },
      dwui: {
        'modal-dialog': {
          ok: '了解'
        }
      }
    },
    en: {
      item: {
        search: 'Search',
        amount: 'Amount',
        fallback: 'Fallback only'
      },
      message: {
        updated: 'Updated {0} to {1}'
      }
    }
  }
});

const contextOf = (app: App): AppContext => {
  // eslint-disable-next-line no-underscore-dangle -- アプリのコンテキストを得る手段が app._context しかないため
  return app._context;
};

describe('label', () => {
  enableAutoUnmount(afterEach);

  describe('resolveLabel', () => {
    describe('when the application has no translation', () => {
      it('returns a string as it is', () => {
        expect(resolveLabel('Save')).toBe('Save');
        expect(resolveLabel('item.search')).toBe('item.search');
      });

      it('returns the code of a LabelCode as it is', () => {
        expect(resolveLabel({ code: 'message.updated', bind: ['a', 'b'] })).toBe('message.updated');
      });

      it('calls a function and returns its result', () => {
        expect(resolveLabel(() => 'Save')).toBe('Save');
      });

      it('returns an empty string when the label is not given', () => {
        expect(resolveLabel(undefined)).toBe('');
      });
    });

    describe('when the application has vue-i18n', () => {
      const appContext = contextOf(createApp({}).use(createTestI18n()));

      it('translates a string that is a translation key', () => {
        expect(resolveLabel('item.search', appContext)).toBe('検索');
      });

      it('returns a string that is not a translation key as it is', () => {
        expect(resolveLabel('Save', appContext)).toBe('Save');
        expect(resolveLabel('price {x | y @:z', appContext)).toBe('price {x | y @:z');
        expect(resolveLabel('item', appContext)).toBe('item');
        expect(resolveLabel('', appContext)).toBe('');
      });

      it('translates a key that exists only in the fallback locale', () => {
        expect(resolveLabel('item.fallback', appContext)).toBe('Fallback only');
      });

      it('translates the code of a LabelCode with its bind', () => {
        expect(resolveLabel({ code: 'message.updated', bind: ['A', 'B'] }, appContext)).toBe('A を B に更新しました');
      });

      it('translates a bind value that is a translation key, and embeds other values as they are', () => {
        expect(resolveLabel({ code: 'message.updated', bind: ['item.amount', 0] }, appContext)).toBe('金額 を 0 に更新しました');
      });

      it('returns the code of a LabelCode as it is when the code is not a translation key', () => {
        expect(resolveLabel({ code: 'Saved', bind: ['item.amount'] }, appContext)).toBe('Saved');
      });

      it('does not translate the result of a function', () => {
        expect(resolveLabel(() => 'item.search', appContext)).toBe('item.search');
      });
    });

    it('uses the application of the rendering component, and follows the locale', async () => {
      const i18n = createTestI18n();
      const Label = defineComponent({
        props: {
          label: {
            type: [String, Object, Function],
            required: true
          }
        },
        setup(props) {
          return () => h('span', resolveLabel(props.label as LabelText));
        }
      });
      const wrapper = mount(Label, {
        props: { label: 'item.search' },
        global: { plugins: [i18n] }
      });
      expect(wrapper.text()).toBe('検索');
      i18n.global.locale.value = 'en';
      await nextTick();
      expect(wrapper.text()).toBe('Search');
    });
  });

  describe('resolveLibraryText', () => {
    const appContext = contextOf(createApp({}).use(createTestI18n()));

    it('uses the override first, and translates it', () => {
      expect(resolveLibraryText('dwui.modal-dialog.ok', 'Go', appContext)).toBe('Go');
      expect(resolveLibraryText('dwui.modal-dialog.ok', 'item.search', appContext)).toBe('検索');
      expect(resolveLibraryText('dwui.modal-dialog.ok', () => 'Go', appContext)).toBe('Go');
    });

    it('uses the translation of the application when there is no override', () => {
      expect(resolveLibraryText('dwui.modal-dialog.ok', undefined, appContext)).toBe('了解');
    });

    it('uses the English default when the application does not translate the key', () => {
      expect(resolveLibraryText('dwui.modal-dialog.cancel', undefined, appContext)).toBe('CANCEL');
      expect(resolveLibraryText('dwui.modal-dialog.ok')).toBe('OK');
    });
  });

  describe('translate of VueCoreOptions', () => {
    const translate = (key: string, params?: unknown[]): string => {
      const messages: Record<string, string> = {
        'item.search': 'Rechercher',
        'message.updated': '{0} -> {1}',
        'dwui.modal-dialog.ok': "D'accord"
      };
      return (messages[key] ?? key).replace(/\{(\d)\}/g, (_, index: string) => String(params?.[Number(index)]));
    };
    const app = createApp({}).use(createTestI18n());
    app.provide(vueCoreOptionsKey, { translate });
    const appContext = contextOf(app);

    it('is used instead of vue-i18n of the application', () => {
      expect(resolveLabel('item.search', appContext)).toBe('Rechercher');
      expect(resolveLabel({ code: 'message.updated', bind: ['item.search', 1] }, appContext)).toBe('Rechercher -> 1');
      expect(resolveLabel('item.amount', appContext)).toBe('item.amount');
      expect(resolveLibraryText('dwui.modal-dialog.ok', undefined, appContext)).toBe("D'accord");
      expect(resolveLibraryText('dwui.modal-dialog.cancel', undefined, appContext)).toBe('CANCEL');
    });

    it('is taken from the options provided above the component', () => {
      const Label = defineComponent({
        setup() {
          const resolver = useLabelResolver();
          return () => h('span', `${resolver.resolveLabel('item.search')} / ${resolveLabel('item.search')}`);
        }
      });
      const wrapper = mount(Label, {
        global: {
          plugins: [createTestI18n()],
          provide: { [vueCoreOptionsKey as symbol]: { translate } }
        }
      });
      expect(wrapper.text()).toBe('Rechercher / Rechercher');
    });
  });

  describe('useLabelResolver', () => {
    it('resolves with the application of the component outside of rendering', () => {
      let resolver: ReturnType<typeof useLabelResolver> | undefined;
      mount(defineComponent({
        setup() {
          resolver = useLabelResolver();
          return () => h('span');
        }
      }), {
        global: { plugins: [createTestI18n()] }
      });
      expect(resolver?.resolveLabel('item.search')).toBe('検索');
      expect(resolver?.resolveLibraryText('dwui.modal-dialog.ok')).toBe('了解');
    });
  });

  describe('isLabelFunction', () => {
    it('tells a function from a string and an object', () => {
      expect(isLabelFunction(() => 'Save')).toBe(true);
      expect(isLabelFunction('Save')).toBe(false);
      expect(isLabelFunction({ label: 'Save' })).toBe(false);
      expect(isLabelFunction(null)).toBe(false);
    });
  });

  describe('isLabelCode', () => {
    it('accepts an object that has only code, or only code and bind', () => {
      expect(isLabelCode({ code: 'item.search' })).toBe(true);
      expect(isLabelCode({ code: 'message.updated', bind: ['a'] })).toBe(true);
      expect(isLabelCode({ code: 'message.updated', bind: undefined })).toBe(true);
    });

    it('rejects an object that has other properties, or a code or a bind of another type', () => {
      expect(isLabelCode({ code: 'E001', message: 'Invalid' })).toBe(false);
      expect(isLabelCode({ code: 1 })).toBe(false);
      expect(isLabelCode({ code: 'E001', bind: 'a' })).toBe(false);
      expect(isLabelCode({ bind: ['a'] })).toBe(false);
    });

    it('rejects a value that is not a plain object', () => {
      expect(isLabelCode('item.search')).toBe(false);
      expect(isLabelCode(['item.search'])).toBe(false);
      expect(isLabelCode(null)).toBe(false);
      expect(isLabelCode(() => 'item.search')).toBe(false);
    });
  });
});
