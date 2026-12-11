import { describe, it, expect, afterEach, vi } from 'vitest';
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import type { VueWrapper } from '@vue/test-utils';
import { renderToString } from 'vue/server-renderer';
import DataTable from '@/data-table.vue';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { VueCoreOptions } from '@/helpers/vue-core-options';
import { compareValues, getValueByPath, headersToCsvColumns, rowToCsvColumns, stringifyValue, toDataTableColumns } from '@/helpers/data-table';
import type { DataTableHeader } from '@/helpers/data-table';

interface Row {
  id: number;
  name: string;
  amount: string;
}

const headers: DataTableHeader<Row>[] = [
  { id: 'id', label: 'ID', type: 'number' },
  { id: 'name', label: () => 'Name' },
  { id: 'amount', label: 'Amount', type: 'number', sortKey: 'amount' }
];

const rows: Row[] = [
  { id: 1, name: 'Taro', amount: '1,000' },
  { id: 2, name: 'Hanako', amount: '300' },
  { id: 3, name: 'Jiro', amount: '20,000' }
];

/**
 * 行をスロットで描画する利用側のコンポーネント
 */
const Host = defineComponent({
  components: { DataTable },
  props: {
    dataList: { type: Array, default: () => rows },
    headers: { type: Array, default: () => headers },
    options: { type: Object, default: () => ({}) }
  },
  data: () => ({ selected: undefined as Row | undefined }),
  template: `
    <DataTable
      ref="table"
      v-slot="{ rows, clickRow, dblclickRow, rowNumber, selectedIndex }"
      :data-list="dataList"
      @emit:select-row="selected = $event"
      :headers="headers"
      v-bind="options"
    >
      <tr
        v-for="(row, index) in rows"
        :key="row.id"
        :data-selected="selectedIndex === index"
        @click="clickRow(row, index)"
        @dblclick="dblclickRow(row, index)"
      >
        <td class="no">{{ rowNumber(index) }}</td>
        <td class="name">{{ row.name }}</td>
        <td class="amount">{{ row.amount }}</td>
      </tr>
    </DataTable>
  `
});

const mountHost = (props: Record<string, unknown> = {}, appOptions?: VueCoreOptions) => {
  const wrapper = mount(Host, { props, attachTo: document.body, global: { provide: appOptions ? { [vueCoreOptionsKey as symbol]: appOptions } : {} } });
  // generic なコンポーネントは findComponent の引数の型に合わないため、名前で探す
  const table = wrapper.findComponent({ name: 'DataTable' }) as VueWrapper;
  return { wrapper, table };
};

/** テンプレート参照経由で defineExpose の関数を呼ぶ */
const exposed = (wrapper: ReturnType<typeof mountHost>['wrapper']) => {
  return wrapper.vm.$refs.table as { getSortContext: () => { sortKey: string; descending: boolean } };
};

const bodyRows = (wrapper: ReturnType<typeof mountHost>['wrapper']) => {
  return wrapper.findAll('tbody tr:not(.dwui-data-table-no-data, .dwui-data-table-loading)');
};

describe('DataTable', () => {
  enableAutoUnmount(afterEach);

  describe('rendering', () => {
    it('renders the headers, the rows from the slot and the controls on both sides', () => {
      const { wrapper } = mountHost();
      expect(wrapper.findAll('th').map(th => th.text())).toEqual(['ID', 'Name', 'Amount']);
      expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
      expect(wrapper.findAll('.dwui-data-table-controls')).toHaveLength(2);
      expect(wrapper.findAll('.dwui-pagination')).toHaveLength(2);
      expect(wrapper.find('[data-test-total-count]').text()).toBe('Total3');
      expect(wrapper.find('.dwui-data-table-no-data').exists()).toBe(false);
    });

    it('numbers the rows across pages', () => {
      const { wrapper } = mountHost({ options: { current: 3, limit: 10 } });
      expect(bodyRows(wrapper).map(tr => tr.find('.no').text())).toEqual(['21', '22', '23']);
    });

    it('shows the no-data row with the label spanning every column', () => {
      const { wrapper } = mountHost({
        dataList: [],
        headers: [{ id: 'a', label: 'A', colspan: 2 }, { id: 'b', label: 'B' }],
        options: { labels: { noData: 'Nothing here' } }
      });
      const noData = wrapper.find('.dwui-data-table-no-data td');
      expect(noData.text()).toBe('Nothing here');
      expect(noData.attributes('colspan')).toBe('3');
    });

    it('renders the rows without the header when the headers are empty', () => {
      const { wrapper } = mountHost({ headers: [] });
      expect(wrapper.find('thead').exists()).toBe(false);
      expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
    });

    it('renders without the header when the headers are not given', () => {
      // generic なコンポーネントは mount の引数の型に合わないため、型を外して渡す
      const wrapper = mount(DataTable as never, { props: { dataList: [] } as never });
      expect(wrapper.find('thead').exists()).toBe(false);
      const noData = wrapper.find('.dwui-data-table-no-data td');
      expect(noData.exists()).toBe(true);
      expect(noData.attributes('colspan')).toBeUndefined();
    });

    it('hides the no-data row with showNoData=false', () => {
      const { wrapper } = mountHost({ dataList: [], options: { showNoData: false } });
      expect(wrapper.find('.dwui-data-table-no-data').exists()).toBe(false);
    });

    it('formats the total count and uses the given labels', () => {
      const { wrapper } = mountHost({
        options: { totalCount: 12345, labels: { totalCount: '合計', totalUnit: '件', limit: '表示件数' } }
      });
      expect(wrapper.find('[data-test-total-count]').text()).toBe('合計12,345件');
      expect(wrapper.find('.dwui-data-table-limit span').text()).toBe('表示件数');
    });

    it('formats the total count with formatTotalCount when given, and names the navigation buttons with the labels', () => {
      const { wrapper } = mountHost({
        options: { totalCount: 12345, formatTotalCount: (count: number) => `${count}`, labels: { nextPage: '次へ' } }
      });
      expect(wrapper.find('[data-test-total-count]').text()).toBe('Total12345');
      expect(wrapper.find('[data-test-pagination-btn-next]').attributes('aria-label')).toBe('次へ');
      expect(wrapper.find('[data-test-pagination-btn-head]').attributes('aria-label')).toBe('First page');
    });

    it('calls label functions again when what they read changes', async () => {
      const language = ref('en');
      const { wrapper } = mountHost({
        options: { labels: { limit: () => language.value === 'en' ? 'Rows per page' : '表示件数' } }
      });
      expect(wrapper.find('.dwui-data-table-limit span').text()).toBe('Rows per page');
      language.value = 'ja';
      await nextTick();
      expect(wrapper.find('.dwui-data-table-limit span').text()).toBe('表示件数');
    });

    it('places the controls and the pagination as told', () => {
      const top = mountHost({ options: { controls: 'top', pagination: 'bottom' } });
      expect(top.wrapper.findAll('.dwui-data-table-controls')).toHaveLength(1);
      expect(top.wrapper.find('.dwui-pagination').exists()).toBe(false);
      const none = mountHost({ options: { controls: 'none' } });
      expect(none.wrapper.find('.dwui-data-table-controls').exists()).toBe(false);
      const bottom = mountHost({ options: { controls: 'bottom', showTotal: false, showLimit: false, showDownloadAll: false } });
      expect(bottom.wrapper.find('[data-test-total-count]').exists()).toBe(false);
      expect(bottom.wrapper.find('[data-test-view-count]').exists()).toBe(false);
      expect(bottom.wrapper.find('[data-test-download-page]').exists()).toBe(true);
      expect(bottom.wrapper.find('[data-test-download-all]').exists()).toBe(false);
    });

    it('names the download buttons with the labels', () => {
      const { wrapper } = mountHost({ options: { labels: { downloadPage: 'このページ', downloadAll: '全件' } } });
      const page = wrapper.find('[data-test-download-page]');
      expect(page.attributes('aria-label')).toBe('このページ');
      expect(page.attributes('title')).toBe('このページ');
      expect(wrapper.find('[data-test-download-all]').attributes('aria-label')).toBe('全件');
    });

    it('renders a header label as HTML only with html=true', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: '<b>A</b>', html: true }, { id: 'b', label: '<b>B</b>' }]
      });
      const [a, b] = wrapper.findAll('th');
      expect(a.find('b').exists()).toBe(true);
      expect(b.find('b').exists()).toBe(false);
      expect(b.text()).toBe('<b>B</b>');
    });

    it('applies width, rowspan, colspan and title to the header cells', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: 'A', width: 120, minWidth: '10%', rowspan: 2, title: 'tip' }]
      });
      const th = wrapper.find('th');
      expect(th.attributes('style')).toContain('width: 120px');
      expect(th.attributes('style')).toContain('min-width: 10%');
      expect(th.attributes('rowspan')).toBe('2');
      expect(th.attributes('title')).toBe('tip');
    });

    it('calls the function of the header title on every render', async () => {
      const locale = ref('en');
      const tips: Record<string, string> = { en: 'tip', ja: 'ヒント' };
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: 'A', title: () => tips[locale.value] }]
      });
      expect(wrapper.find('th').attributes('title')).toBe('tip');
      locale.value = 'ja';
      await nextTick();
      expect(wrapper.find('th').attributes('title')).toBe('ヒント');
    });

    it('shows the loading indicator instead of the rows while loading', () => {
      const { wrapper } = mountHost({ options: { loading: true } });
      expect(bodyRows(wrapper)).toHaveLength(0);
      expect(wrapper.find('tbody tr.dwui-data-table-loading td').attributes('colspan')).toBe(String(headers.length));
      expect(wrapper.find('tbody .dwui-data-table-loading-spinner').exists()).toBe(true);
      expect(wrapper.find('.dwui-data-table-content').classes()).toContain('dwui-loading');
    });

    it('passes attributes to the root element', () => {
      const { table } = mountHost({ options: { class: 'mt8', style: 'width: 800px' } });
      expect(table.classes()).toContain('mt8');
      expect(table.attributes('style')).toContain('width: 800px');
    });

    it('renders on the server', async () => {
      const app = createSSRApp(Host);
      const html = await renderToString(app);
      expect(html).toContain('dwui-data-table');
      expect(html).toContain('Hanako');
    });
  });

  describe('controls', () => {
    it('emits the page, the limit and the download events', async () => {
      const { wrapper, table } = mountHost({ options: { totalCount: 50, limit: 10 } });
      await wrapper.find('[data-test-pagination-btn-next]').trigger('click');
      await wrapper.find('[data-test-download-page]').trigger('click');
      await wrapper.find('[data-test-download-all]').trigger('click');
      const input = wrapper.find<HTMLInputElement>('[data-test-view-count]');
      input.element.value = '25';
      await input.trigger('change');
      expect(table.emitted('emit:changePage')).toEqual([[2]]);
      expect(table.emitted('emit:downloadPage')).toHaveLength(1);
      expect(table.emitted('emit:downloadAll')).toHaveLength(1);
      expect(table.emitted('emit:changeLimit')).toEqual([[25]]);
    });

    it('shows a warning instead of emitting the download events when there are no headers', async () => {
      const { wrapper, table } = mountHost({ headers: [] });
      await wrapper.find('[data-test-download-page]').trigger('click');
      await nextTick();
      const dialog = document.querySelector('.dwui-modal-dialog');
      expect(dialog?.textContent).toContain('no headers are specified');
      dialog?.remove();
      await wrapper.find('[data-test-download-all]').trigger('click');
      await nextTick();
      expect(document.querySelector('.dwui-modal-dialog')?.textContent).toContain('no headers are specified');
      document.querySelector('.dwui-modal-dialog')?.remove();
      expect(table.emitted('emit:downloadPage')).toBeUndefined();
      expect(table.emitted('emit:downloadAll')).toBeUndefined();
    });

    it('clamps the limit to 1 and maxLimit, and does not emit the same limit', async () => {
      const { wrapper, table } = mountHost({ options: { limit: 10, maxLimit: 500 } });
      const input = wrapper.find<HTMLInputElement>('[data-test-view-count]');
      input.element.value = '9999';
      await input.trigger('change');
      expect(input.element.value).toBe('500');
      input.element.value = '0';
      await input.trigger('change');
      expect(input.element.value).toBe('1');
      input.element.value = '10';
      await input.trigger('change');
      expect(table.emitted('emit:changeLimit')).toEqual([[500], [1]]);
    });
  });

  describe('selection', () => {
    it('selects a row on click, marks it and deselects on the second click', async () => {
      const { wrapper, table } = mountHost();
      await bodyRows(wrapper)[1].trigger('click');
      expect(table.emitted('emit:selectRow')).toEqual([[rows[1], 1]]);
      expect(wrapper.vm.selected).toEqual(rows[1]);
      expect(bodyRows(wrapper)[1].classes()).toContain('dwui-selected');
      expect(bodyRows(wrapper)[1].attributes('data-selected')).toBe('true');
      await bodyRows(wrapper)[1].trigger('click');
      expect(table.emitted('emit:selectRow')?.[1]).toEqual([undefined, -1]);
      expect(wrapper.vm.selected).toBeUndefined();
      expect(bodyRows(wrapper)[1].classes()).not.toContain('dwui-selected');
    });

    it('does nothing on click with selectable=false', async () => {
      const { wrapper, table } = mountHost({ options: { selectable: false } });
      await bodyRows(wrapper)[0].trigger('click');
      expect(table.emitted('emit:selectRow')).toBeUndefined();
      expect(table.classes()).not.toContain('dwui-selectable');
    });

    it('keeps the selection by content when the row objects are replaced', async () => {
      const { wrapper } = mountHost();
      await bodyRows(wrapper)[2].trigger('click');
      await wrapper.setProps({ dataList: rows.map(row => ({ ...row })) });
      await nextTick();
      expect(bodyRows(wrapper)[2].classes()).toContain('dwui-selected');
    });

    it('selects on double click and emits the double click', async () => {
      const { wrapper, table } = mountHost();
      await bodyRows(wrapper)[2].trigger('dblclick');
      expect(table.emitted('emit:selectRow')).toEqual([[rows[2], 2]]);
      expect(table.emitted('emit:dblclickRow')).toEqual([[rows[2], 2]]);
    });

    it('moves the selection with the arrow keys while the table has focus', async () => {
      const { wrapper, table } = mountHost();
      const pane = wrapper.find('.dwui-data-table-content');
      await pane.trigger('keydown', { key: 'ArrowDown' });
      expect(table.emitted('emit:selectRow')).toBeUndefined();

      await bodyRows(wrapper)[0].trigger('click');
      expect(document.activeElement).toBe(pane.element);
      await pane.trigger('keydown', { key: 'ArrowDown' });
      expect(table.emitted('emit:selectRow')?.[1]).toEqual([rows[1], 1]);
      expect(bodyRows(wrapper)[1].classes()).toContain('dwui-selected');

      await pane.trigger('keydown', { key: 'ArrowUp' });
      await pane.trigger('keydown', { key: 'ArrowUp' });
      expect(table.emitted('emit:selectRow')?.[2]).toEqual([rows[0], 0]);
      expect(table.emitted('emit:selectRow')).toHaveLength(3);
    });

    it('leaves the arrow keys to an element inside the table and to the rest of the page', async () => {
      const { wrapper, table } = mountHost();
      await bodyRows(wrapper)[0].trigger('click');
      const sort = wrapper.find('.dwui-data-table-sort');
      await sort.trigger('keydown', { key: 'ArrowDown' });
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
      await nextTick();
      expect(table.emitted('emit:selectRow')).toHaveLength(1);
      expect(bodyRows(wrapper)[0].classes()).toContain('dwui-selected');
    });

    it('clears the selection when loading finishes', async () => {
      const { wrapper, table } = mountHost();
      await bodyRows(wrapper)[0].trigger('click');
      await wrapper.setProps({ options: { loading: true } });
      await wrapper.setProps({ options: { loading: false } });
      expect(table.emitted('emit:selectRow')?.[1]).toEqual([undefined, -1]);
    });

    it('marks the new row with the class when the rows are re-rendered', async () => {
      const { wrapper } = mountHost();
      await bodyRows(wrapper)[0].trigger('click');
      await wrapper.setProps({ dataList: [rows[2], rows[0], rows[1]] });
      await nextTick();
      expect(bodyRows(wrapper).map(tr => tr.classes().includes('dwui-selected'))).toEqual([false, true, false]);
    });
  });

  describe('sorting', () => {
    describe('page mode', () => {
      it('shows the rows sorted ascending, then descending, and shows the caret', async () => {
        const { wrapper, table } = mountHost({ options: { sortMode: 'page' } });
        const amount = wrapper.findAll('.dwui-data-table-sort')[2];
        await amount.trigger('click');
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Hanako', 'Taro', 'Jiro']);
        expect(bodyRows(wrapper).map(tr => tr.find('.no').text())).toEqual(['1', '2', '3']);
        expect(table.emitted('emit:changeSort')).toEqual([[{ sortKey: 'amount', descending: false }]]);
        expect(wrapper.findAll('th')[2].attributes('aria-sort')).toBe('ascending');
        expect(wrapper.findAll('th')[2].find('svg').exists()).toBe(true);
        expect(wrapper.findAll('th')[0].find('svg').exists()).toBe(false);
        await amount.trigger('click');
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Jiro', 'Taro', 'Hanako']);
        expect(wrapper.findAll('th')[2].attributes('aria-sort')).toBe('descending');
        expect(exposed(wrapper).getSortContext()).toEqual({ sortKey: 'amount', descending: true });
      });

      it('keeps the selection on the same row and reports its index in the shown order', async () => {
        const { wrapper, table } = mountHost({ options: { sortMode: 'page' } });
        await bodyRows(wrapper)[0].trigger('click');
        expect(table.emitted('emit:selectRow')).toEqual([[rows[0], 0]]);
        await wrapper.findAll('.dwui-data-table-sort')[2].trigger('click');
        expect(bodyRows(wrapper)[1].classes()).toContain('dwui-selected');
        await wrapper.find('.dwui-data-table-content').trigger('keydown', { key: 'ArrowDown' });
        expect(table.emitted('emit:selectRow')?.[1]).toEqual([rows[2], 2]);
      });

      it('does not change the given list', async () => {
        const list = [...rows];
        const { wrapper } = mountHost({ dataList: list, options: { sortMode: 'page' } });
        await wrapper.findAll('.dwui-data-table-sort')[0].trigger('click');
        expect(list.map(row => row.id)).toEqual([1, 2, 3]);
      });

      it('uses the compare function of the header when given', async () => {
        const { wrapper } = mountHost({
          headers: [{ id: 'name', label: 'Name', compare: (a: Row, b: Row) => a.name.length - b.name.length }],
          options: { sortMode: 'page' }
        });
        await wrapper.find('.dwui-data-table-sort').trigger('click');
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Jiro', 'Hanako']);
      });

      it('sorts with Enter on the focused header', async () => {
        const { wrapper, table } = mountHost({ options: { sortMode: 'page' } });
        const sort = wrapper.find('.dwui-data-table-sort');
        expect(sort.attributes('role')).toBe('button');
        expect(sort.attributes('tabindex')).toBe('0');
        await sort.trigger('keydown', { key: 'Enter' });
        expect(table.emitted('emit:changeSort')).toHaveLength(1);
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
      });

      it('does nothing with sortable=false or without rows', async () => {
        const off = mountHost({ options: { sortMode: 'page', sortable: false } });
        expect(off.wrapper.find('.dwui-data-table-sort').attributes('role')).toBeUndefined();
        await off.wrapper.findAll('.dwui-data-table-sort')[2].trigger('click');
        expect(off.table.emitted('emit:changeSort')).toBeUndefined();
        expect(bodyRows(off.wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
        const empty = mountHost({ dataList: [], options: { sortMode: 'page' } });
        await empty.wrapper.find('.dwui-data-table-sort').trigger('click');
        expect(empty.table.emitted('emit:changeSort')).toBeUndefined();
      });

      it('forgets the sort when loading finishes', async () => {
        const { wrapper } = mountHost({ options: { sortMode: 'page' } });
        await wrapper.findAll('.dwui-data-table-sort')[2].trigger('click');
        await wrapper.setProps({ options: { sortMode: 'page', loading: true } });
        await wrapper.setProps({ options: { sortMode: 'page', loading: false } });
        expect(exposed(wrapper).getSortContext()).toEqual({ sortKey: '', descending: false });
        expect(wrapper.find('th svg').exists()).toBe(false);
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
      });
    });

    describe('remote mode', () => {
      it('notifies the sort condition without sorting the rows, and keeps it after loading', async () => {
        const { wrapper, table } = mountHost();
        const amount = wrapper.findAll('.dwui-data-table-sort')[2];
        await amount.trigger('click');
        expect(table.emitted('emit:changeSort')).toEqual([[{ sortKey: 'amount', descending: false }]]);
        expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
        expect(wrapper.findAll('th')[2].attributes('aria-sort')).toBe('ascending');

        await wrapper.setProps({ options: { loading: true } });
        await wrapper.setProps({ options: { loading: false } });
        expect(wrapper.findAll('th')[2].attributes('aria-sort')).toBe('ascending');
        expect(exposed(wrapper).getSortContext()).toEqual({ sortKey: 'amount', descending: false });

        await amount.trigger('click');
        expect(table.emitted('emit:changeSort')?.[1]).toEqual([{ sortKey: 'amount', descending: true }]);
      });
    });
  });

  describe('reordering', () => {
    /** 行の高さを 20px として、行の位置を決める */
    const layoutRows = (wrapper: ReturnType<typeof mountHost>['wrapper']) => {
      const trs = bodyRows(wrapper);
      trs.forEach((tr, index) => {
        vi.spyOn(tr.element, 'getBoundingClientRect').mockReturnValue({ top: index * 20, height: 20 } as DOMRect);
      });
      return trs;
    };

    it('makes the rows draggable only with reorderable=true', async () => {
      const { wrapper } = mountHost();
      expect(bodyRows(wrapper).every(tr => !(tr.element as HTMLElement).draggable)).toBe(true);
      expect(wrapper.find('.dwui-data-table').classes()).not.toContain('dwui-reorderable');
      await wrapper.setProps({ options: { reorderable: true } });
      expect(bodyRows(wrapper).every(tr => (tr.element as HTMLElement).draggable)).toBe(true);
      expect(wrapper.find('.dwui-data-table').classes()).toContain('dwui-reorderable');
    });

    it('emits the indexes before and after the move when a row is dropped below a later row', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true } });
      const trs = layoutRows(wrapper);
      await trs[0].trigger('dragstart');
      await trs[2].trigger('dragover', { clientY: 55 });
      expect(trs[0].classes()).toContain('dwui-dragging');
      expect(trs[2].classes()).toContain('dwui-drop-after');
      await trs[2].trigger('drop');
      expect(table.emitted('emit:reorder')).toEqual([[0, 2]]);
      expect(wrapper.find('.dwui-dragging, .dwui-drop-before, .dwui-drop-after').exists()).toBe(false);
    });

    it('emits the indexes when a row is dropped above an earlier row', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true } });
      const trs = layoutRows(wrapper);
      await trs[2].trigger('dragstart');
      await trs[0].trigger('dragover', { clientY: 5 });
      expect(trs[0].classes()).toContain('dwui-drop-before');
      await trs[0].trigger('drop');
      expect(table.emitted('emit:reorder')).toEqual([[2, 0]]);
    });

    it('shows the line above the row that follows the position', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true } });
      const trs = layoutRows(wrapper);
      await trs[2].trigger('dragstart');
      await trs[0].trigger('dragover', { clientY: 15 });
      expect(trs[1].classes()).toContain('dwui-drop-before');
      await trs[0].trigger('drop');
      expect(table.emitted('emit:reorder')).toEqual([[2, 1]]);
    });

    it('does not emit when the row would stay where it is', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true } });
      const trs = layoutRows(wrapper);
      await trs[1].trigger('dragstart');
      await trs[0].trigger('dragover', { clientY: 15 });
      await trs[0].trigger('drop');
      await trs[1].trigger('dragstart');
      await trs[2].trigger('dragover', { clientY: 45 });
      await trs[2].trigger('drop');
      expect(wrapper.find('.dwui-drop-before, .dwui-drop-after').exists()).toBe(false);
      expect(table.emitted('emit:reorder')).toBeUndefined();
    });

    it('clears the state when the drag ends without a drop', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true } });
      const trs = layoutRows(wrapper);
      await trs[0].trigger('dragstart');
      await trs[2].trigger('dragover', { clientY: 55 });
      await trs[2].trigger('dragleave', { relatedTarget: document.body });
      expect(wrapper.find('.dwui-drop-before, .dwui-drop-after').exists()).toBe(false);
      await trs[0].trigger('dragend');
      expect(wrapper.find('.dwui-dragging').exists()).toBe(false);
      await trs[2].trigger('drop');
      expect(table.emitted('emit:reorder')).toBeUndefined();
    });

    it('ignores drags without reorderable', async () => {
      const { wrapper, table } = mountHost();
      const trs = layoutRows(wrapper);
      await trs[0].trigger('dragstart');
      await trs[2].trigger('dragover', { clientY: 55 });
      await trs[2].trigger('drop');
      expect(table.emitted('emit:reorder')).toBeUndefined();
    });

    it('does not start a drag while a control in the row has focus', async () => {
      const wrapper = mount(defineComponent({
        components: { DataTable },
        data: () => ({ rows }),
        template: `
          <DataTable v-slot="{ rows }" :data-list="rows" reorderable>
            <tr v-for="row in rows" :key="row.id"><td><input></td></tr>
          </DataTable>
        `
      }), { attachTo: document.body });
      const trs = wrapper.findAll('tbody tr');
      (trs[0].find('input').element as HTMLInputElement).focus();
      const event = new Event('dragstart', { bubbles: true, cancelable: true });
      trs[0].element.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      // ほかの行の入力欄にフォーカスがあっても、その行以外はドラッグできる
      const other = new Event('dragstart', { bubbles: true, cancelable: true });
      trs[1].element.dispatchEvent(other);
      expect(other.defaultPrevented).toBe(false);
    });

    it('disables sorting while reorderable', async () => {
      const { wrapper, table } = mountHost({ options: { reorderable: true, sortMode: 'page' } });
      expect(wrapper.find('.dwui-data-table-sort').attributes('role')).toBeUndefined();
      await wrapper.findAll('.dwui-data-table-sort')[1].trigger('click');
      expect(table.emitted('emit:changeSort')).toBeUndefined();
      expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Taro', 'Hanako', 'Jiro']);
    });
  });

  describe('resizing', () => {
    it('shows a resizer on every column but the last, and none with resizable=false', () => {
      expect(mountHost().wrapper.findAll('.dwui-data-table-resizer')).toHaveLength(2);
      expect(mountHost({ options: { resizable: false } }).wrapper.findAll('.dwui-data-table-resizer')).toHaveLength(0);
    });

    it('fixes the widths at the start, moves the border and shares the change with the right columns', async () => {
      const { wrapper, table } = mountHost();
      for (const th of wrapper.findAll('th')) {
        vi.spyOn(th.element, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);
      }
      const resizer = wrapper.find('.dwui-data-table-resizer');
      (resizer.element as HTMLElement).setPointerCapture = vi.fn();
      await resizer.trigger('pointerdown', { clientX: 100, pointerId: 1 });
      expect(wrapper.findAll('th').map(th => th.attributes('style'))).toEqual(['width: 100px;', 'width: 100px;', 'width: 100px;']);
      await resizer.trigger('pointermove', { clientX: 140 });
      expect(wrapper.findAll('th').map(th => th.attributes('style'))).toEqual(['width: 140px;', 'width: 80px;', 'width: 80px;']);
      await resizer.trigger('pointerup');
      const emitted = table.emitted('emit:updateHeader') as DataTableHeader<Row>[][][];
      expect(emitted).toHaveLength(2);
      expect(emitted[1][0].map(header => header.width)).toEqual([140, 80, 80]);
      await resizer.trigger('pointermove', { clientX: 200 });
      expect(wrapper.find('th').attributes('style')).toBe('width: 140px;');
    });
  });

  describe('grouped headers', () => {
    const groupedHeaders: DataTableHeader<Row>[] = [
      { id: 'id', label: 'ID', type: 'number' },
      {
        id: 'detail',
        label: 'Detail',
        title: 'Detail of the row',
        children: [
          { id: 'name', label: 'Name', width: 120 },
          { id: 'amount', label: 'Amount', type: 'number', width: 80 }
        ]
      }
    ];

    const headerRows = (wrapper: ReturnType<typeof mountHost>['wrapper']) => {
      return wrapper.findAll('thead tr').map(tr => tr.findAll('th'));
    };

    it('renders a single header row and no colgroup when no header has children', () => {
      const { wrapper } = mountHost();
      expect(wrapper.findAll('thead tr')).toHaveLength(1);
      expect(wrapper.find('colgroup').exists()).toBe(false);
      expect(wrapper.find('.dwui-data-table').classes()).not.toContain('dwui-grouped');
    });

    it('treats a header with empty children as a column', () => {
      const { wrapper } = mountHost({ headers: [{ id: 'id', label: 'ID', children: [] }, { id: 'name', label: 'Name' }] });
      expect(wrapper.findAll('thead tr')).toHaveLength(1);
      expect(wrapper.findAll('th').map(th => th.text())).toEqual(['ID', 'Name']);
    });

    it('renders the grouping header above its children and spans the other columns over both rows', () => {
      const { wrapper } = mountHost({ headers: groupedHeaders });
      const [upper, lower] = headerRows(wrapper);
      expect(wrapper.find('.dwui-data-table').classes()).toContain('dwui-grouped');
      expect(upper.map(th => th.text())).toEqual(['ID', 'Detail']);
      expect(upper.map(th => th.attributes('rowspan'))).toEqual(['2', undefined]);
      expect(upper.map(th => th.attributes('colspan'))).toEqual([undefined, '2']);
      expect(upper.map(th => th.attributes('scope'))).toEqual(['col', 'colgroup']);
      expect(upper[1].attributes('title')).toBe('Detail of the row');
      expect(lower.map(th => th.text())).toEqual(['Name', 'Amount']);
      expect(lower.map(th => th.attributes('scope'))).toEqual(['col', 'col']);
    });

    it('marks the cells on the right edge of the table', () => {
      const { wrapper } = mountHost({ headers: groupedHeaders });
      const [upper, lower] = headerRows(wrapper);
      expect(upper.map(th => th.classes('dwui-last-column'))).toEqual([false, true]);
      expect(lower.map(th => th.classes('dwui-last-column'))).toEqual([false, true]);
    });

    it('adds the colspan of the children to the grouping header', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'detail', label: 'Detail', children: [{ id: 'id', label: 'ID' }, { id: 'name', label: 'Name', colspan: 2 }] }],
        dataList: []
      });
      const [upper] = headerRows(wrapper);
      expect(upper[0].attributes('colspan')).toBe('3');
      expect(wrapper.findAll('col').map(col => col.attributes('span'))).toEqual(['1', '2']);
      expect(wrapper.find('.dwui-data-table-no-data td').attributes('colspan')).toBe('3');
    });

    it('puts the widths of the columns on col', () => {
      const { wrapper } = mountHost({ headers: groupedHeaders });
      expect(wrapper.findAll('col').map(col => col.attributes('style'))).toEqual([undefined, 'width: 120px;', 'width: 80px;']);
    });

    it('divides the width of the grouping header equally when no child has a width', () => {
      const toHeaders = (width: string | number): DataTableHeader<Row>[] => [
        { id: 'id', label: 'ID' },
        { id: 'detail', label: 'Detail', width, children: [{ id: 'name', label: 'Name' }, { id: 'amount', label: 'Amount' }] }
      ];
      expect(mountHost({ headers: toHeaders(200) }).wrapper.findAll('col').map(col => col.attributes('style'))).toEqual([undefined, 'width: 100px;', 'width: 100px;']);
      expect(mountHost({ headers: toHeaders('300px') }).wrapper.findAll('col').map(col => col.attributes('style'))).toEqual([undefined, 'width: 150px;', 'width: 150px;']);
      expect(mountHost({ headers: toHeaders('40%') }).wrapper.findAll('col').map(col => col.attributes('style'))).toEqual([undefined, 'width: calc(40% / 2);', 'width: calc(40% / 2);']);
    });

    it('ignores the width of the grouping header when a child has a width', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'detail', label: 'Detail', width: 500, children: [{ id: 'name', label: 'Name', width: 120 }, { id: 'amount', label: 'Amount' }] }]
      });
      expect(wrapper.findAll('col').map(col => col.attributes('style'))).toEqual(['width: 120px;', undefined]);
    });

    it('sorts by the children and not by the grouping header', async () => {
      const { wrapper, table } = mountHost({ headers: groupedHeaders, options: { sortMode: 'page' } });
      const [upper, lower] = headerRows(wrapper);
      expect(upper[1].find('.dwui-data-table-sort').attributes('role')).toBeUndefined();
      await upper[1].find('.dwui-data-table-sort').trigger('click');
      expect(table.emitted('emit:changeSort')).toBeUndefined();
      await lower[1].find('.dwui-data-table-sort').trigger('click');
      expect(table.emitted('emit:changeSort')).toEqual([[{ sortKey: 'amount', descending: false }]]);
      expect(bodyRows(wrapper).map(tr => tr.find('.amount').text())).toEqual(['300', '1,000', '20,000']);
      expect(headerRows(wrapper)[1][1].attributes('aria-sort')).toBe('ascending');
    });

    it('shows a resizer on every column but the last, and none on the grouping header', () => {
      const { wrapper } = mountHost({ headers: groupedHeaders });
      const [upper, lower] = headerRows(wrapper);
      expect(upper.map(th => th.find('.dwui-data-table-resizer').exists())).toEqual([true, false]);
      expect(lower.map(th => th.find('.dwui-data-table-resizer').exists())).toEqual([true, false]);
    });

    it('resizes the children and emits the headers in the nested form', async () => {
      const { wrapper, table } = mountHost({ headers: groupedHeaders });
      for (const th of wrapper.findAll('th')) {
        vi.spyOn(th.element, 'getBoundingClientRect').mockReturnValue({ width: 100 } as DOMRect);
      }
      const resizer = headerRows(wrapper)[1][0].find('.dwui-data-table-resizer');
      (resizer.element as HTMLElement).setPointerCapture = vi.fn();
      await resizer.trigger('pointerdown', { clientX: 100, pointerId: 1 });
      await resizer.trigger('pointermove', { clientX: 130 });
      await resizer.trigger('pointerup');
      expect(wrapper.findAll('col').map(col => col.attributes('style'))).toEqual(['width: 100px;', 'width: 130px;', 'width: 70px;']);
      const emitted = table.emitted('emit:updateHeader') as DataTableHeader<Row>[][][];
      const [id, detail] = emitted[1][0];
      expect(id.width).toBe(100);
      expect(detail.width).toBeUndefined();
      expect(detail.children?.map(child => child.width)).toEqual([130, 70]);
    });
  });

  describe('tableLayout', () => {
    const table = (wrapper: ReturnType<typeof mountHost>['wrapper']) => wrapper.find('table');

    it('is auto by default, and does not mark the root or style the table', () => {
      const { wrapper } = mountHost({ headers: [{ id: 'a', label: 'A', width: 120 }] });
      expect(wrapper.find('.dwui-data-table').classes()).not.toContain('dwui-table-layout-fixed');
      expect(table(wrapper).attributes('style')).toBeUndefined();
    });

    it('marks the root with fixed, and sets the total of the column widths as the minimum width of the table', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: 'A', width: 40 }, { id: 'b', label: 'B', width: '120.5px' }, { id: 'c', label: 'C', minWidth: 150 }, { id: 'd', label: 'D' }],
        options: { tableLayout: 'fixed' }
      });
      expect(wrapper.find('.dwui-data-table').classes()).toContain('dwui-table-layout-fixed');
      expect(table(wrapper).attributes('style')).toContain('min-width: 310.5px');
    });

    it('sets no minimum width when a column is sized in another unit than px', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: 'A', width: 40 }, { id: 'b', label: 'B', width: '10%' }],
        options: { tableLayout: 'fixed' }
      });
      expect(wrapper.find('.dwui-data-table').classes()).toContain('dwui-table-layout-fixed');
      expect(table(wrapper).attributes('style')).toBeUndefined();
    });

    it('lets tableStyle override the minimum width', () => {
      const { wrapper } = mountHost({
        headers: [{ id: 'a', label: 'A', width: 40 }],
        options: { tableLayout: 'fixed', tableStyle: { minWidth: '800px' } }
      });
      expect(table(wrapper).attributes('style')).toContain('min-width: 800px');
      expect(table(wrapper).attributes('style')).not.toContain('min-width: 40px');
    });

    it('wraps the header labels with fixed and not with auto, unless nowrap of the header tells otherwise', () => {
      const headers = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B', nowrap: true }, { id: 'c', label: 'C', nowrap: false }];
      const wraps = (wrapper: ReturnType<typeof mountHost>['wrapper']) => wrapper.findAll('th').map(th => th.classes().includes('dwui-wrap'));
      expect(wraps(mountHost({ headers }).wrapper)).toEqual([false, false, true]);
      expect(wraps(mountHost({ headers, options: { tableLayout: 'fixed' } }).wrapper)).toEqual([true, false, true]);
    });

    it('uses the provided dataTable option when the prop is not given, and prefers the prop', () => {
      const appOptions: VueCoreOptions = { dataTable: { tableLayout: 'fixed' } };
      expect(mountHost({}, appOptions).wrapper.find('.dwui-data-table').classes()).toContain('dwui-table-layout-fixed');
      expect(mountHost({ options: { tableLayout: 'auto' } }, appOptions).wrapper.find('.dwui-data-table').classes()).not.toContain('dwui-table-layout-fixed');
    });
  });

  describe('size', () => {
    const style = (wrapper: ReturnType<typeof mountHost>['wrapper'], selector: string) => wrapper.find(selector).attributes('style') ?? '';

    it('styles nothing by default', () => {
      const { wrapper } = mountHost();
      expect(wrapper.find('.dwui-data-table').attributes('style')).toBeUndefined();
      expect(wrapper.find('.dwui-data-table-content').attributes('style')).toBeUndefined();
      expect(wrapper.find('table').attributes('style')).toBeUndefined();
      expect(wrapper.find('.dwui-data-table').classes()).not.toContain('dwui-outer-height');
    });

    it('sets the sizes of outerStyle on the root', () => {
      const { wrapper } = mountHost({
        options: {
          outerStyle: {
            width: '600px',
            minWidth: '300px',
            maxWidth: '80%',
            height: '50vh',
            minHeight: '100px',
            maxHeight: '400px'
          }
        }
      });
      const root = style(wrapper, '.dwui-data-table');
      expect(root).toContain('width: 600px');
      expect(root).toContain('min-width: 300px');
      expect(root).toContain('max-width: 80%');
      expect(root).toContain('height: 50vh');
      expect(root).toContain('min-height: 100px');
      expect(root).toContain('max-height: 400px');
      expect(wrapper.find('.dwui-data-table').classes()).toContain('dwui-outer-height');
    });

    it('sets the heights of tableStyle on the scrolling area', () => {
      const { wrapper } = mountHost({
        options: {
          tableStyle: {
            height: '300px',
            minHeight: '100px',
            maxHeight: '50vh'
          }
        }
      });
      const content = style(wrapper, '.dwui-data-table-content');
      expect(content).toContain('height: 300px');
      expect(content).toContain('min-height: 100px');
      expect(content).toContain('max-height: 50vh');
      expect(wrapper.find('.dwui-data-table').attributes('style')).toBeUndefined();
      expect(wrapper.find('table').attributes('style')).toBeUndefined();
    });

    it('ignores the heights of tableStyle when outerStyle has a height', () => {
      const { wrapper } = mountHost({
        options: {
          outerStyle: { maxHeight: '400px' },
          tableStyle: { height: '300px' }
        }
      });
      expect(wrapper.find('.dwui-data-table-content').attributes('style')).toBeUndefined();
      expect(wrapper.find('table').attributes('style')).toBeUndefined();
    });

    it('makes the root follow the width of tableStyle without exceeding its container', () => {
      const { wrapper } = mountHost({ options: { tableStyle: { width: '1400px' } } });
      const root = style(wrapper, '.dwui-data-table');
      expect(root).toContain('width: 1400px');
      expect(root).toContain('max-width: 100%');
      expect(style(wrapper, 'table')).toBe('min-width: 1400px;');
    });

    it('sets the width of tableStyle on the table when outerStyle has a width', () => {
      const { wrapper } = mountHost({
        options: {
          outerStyle: { width: '1000px' },
          tableStyle: { width: '1400px' }
        }
      });
      const root = style(wrapper, '.dwui-data-table');
      expect(root).toContain('width: 1000px');
      expect(root).not.toContain('max-width');
      expect(style(wrapper, 'table')).toBe('width: 1400px;');
    });

    it('makes the root follow the max-width of tableStyle, and leaves it alone with the min-width', () => {
      const max = mountHost({ options: { tableStyle: { maxWidth: '800px' } } }).wrapper;
      expect(style(max, '.dwui-data-table')).toBe('max-width: 800px;');
      expect(style(max, 'table')).toBe('max-width: 800px;');
      const min = mountHost({ options: { tableStyle: { minWidth: '800px' } } }).wrapper;
      expect(min.find('.dwui-data-table').attributes('style')).toBeUndefined();
      expect(style(min, 'table')).toBe('min-width: 800px;');
    });

    it('keeps the total of the column widths as the minimum width when it is larger than the width of tableStyle', () => {
      const fixedHeaders = [{ id: 'a', label: 'A', width: 400 }, { id: 'b', label: 'B', width: 400 }];
      const narrow = mountHost({
        headers: fixedHeaders,
        options: { tableLayout: 'fixed', tableStyle: { width: '600px' } }
      }).wrapper;
      expect(style(narrow, 'table')).toBe('min-width: 800px;');
      const wide = mountHost({
        headers: fixedHeaders,
        options: { tableLayout: 'fixed', tableStyle: { width: '1000px' } }
      }).wrapper;
      expect(style(wide, 'table')).toBe('min-width: 1000px;');
    });

    it('reads the sizes from a string and from an array, in kebab-case too', () => {
      const text = mountHost({ options: { tableStyle: 'width: 1400px; max-height: 300px' } }).wrapper;
      expect(style(text, '.dwui-data-table')).toContain('width: 1400px');
      expect(style(text, '.dwui-data-table-content')).toBe('max-height: 300px;');
      expect(style(text, 'table')).toBe('min-width: 1400px;');
      const list = mountHost({ options: { tableStyle: [{ 'max-height': '300px' }, { maxHeight: '500px' }] } }).wrapper;
      expect(style(list, '.dwui-data-table-content')).toBe('max-height: 500px;');
    });

    it('puts the other properties of tableStyle on the table, and those of outerStyle on the root', () => {
      const { wrapper } = mountHost({
        options: {
          outerStyle: {
            maxHeight: '400px',
            marginBottom: '8px'
          },
          tableStyle: {
            maxHeight: '300px',
            borderSpacing: '2px'
          }
        }
      });
      const root = style(wrapper, '.dwui-data-table');
      expect(root).toContain('max-height: 400px');
      expect(root).toContain('margin-bottom: 8px');
      expect(style(wrapper, 'table')).toBe('border-spacing: 2px;');
    });

    it('merges the provided dataTable option and the prop by property, and prefers the prop', () => {
      const appOptions: VueCoreOptions = {
        dataTable: {
          outerStyle: { maxWidth: '90%' },
          tableStyle: { maxHeight: '300px' }
        }
      };
      expect(style(mountHost({}, appOptions).wrapper, '.dwui-data-table-content')).toBe('max-height: 300px;');
      const merged = mountHost({
        options: {
          outerStyle: { minWidth: '300px' },
          tableStyle: { width: '1400px' }
        }
      }, appOptions).wrapper;
      expect(style(merged, '.dwui-data-table-content')).toBe('max-height: 300px;');
      expect(style(merged, 'table')).toBe('min-width: 1400px;');
      expect(style(merged, '.dwui-data-table')).toContain('min-width: 300px');
      expect(style(merged, '.dwui-data-table')).toContain('max-width: 90%');
      expect(style(mountHost({ options: { tableStyle: { maxHeight: '500px' } } }, appOptions).wrapper, '.dwui-data-table-content')).toBe('max-height: 500px;');
    });

    it('lets the style attribute override the sizes of outerStyle', () => {
      const { wrapper } = mountHost({
        options: {
          outerStyle: { width: '600px' },
          style: 'width: 700px'
        }
      });
      const root = style(wrapper, '.dwui-data-table');
      expect(root).toContain('width: 700px');
      expect(root).not.toContain('width: 600px');
    });
  });

  describe('vueCoreOptionsKey', () => {
    it('uses the provided dataTable options when the props are not given', async () => {
      const { wrapper } = mountHost({}, {
        dataTable: {
          labels: { totalCount: '合計', totalUnit: '件' },
          controls: 'top',
          sortMode: 'page',
          selectable: false
        }
      });
      expect(wrapper.find('[data-test-total-count]').text()).toBe('合計3件');
      expect(wrapper.findAll('.dwui-data-table-controls')).toHaveLength(1);
      await bodyRows(wrapper)[0].trigger('click');
      expect(bodyRows(wrapper)[0].attributes('data-selected')).toBe('false');
      await wrapper.findAll('.dwui-data-table-sort')[1].trigger('click');
      expect(bodyRows(wrapper).map(tr => tr.find('.name').text())).toEqual(['Hanako', 'Jiro', 'Taro']);
    });

    it('keeps a provided false for a boolean prop that is not given', () => {
      const { wrapper } = mountHost({ dataList: [] }, { dataTable: { showTotal: false, showNoData: false } });
      expect(wrapper.find('[data-test-total-count]').exists()).toBe(false);
      expect(wrapper.find('.dwui-data-table-no-data').exists()).toBe(false);
    });

    it('prefers the props over the provided options, and merges the labels by property', () => {
      const { wrapper } = mountHost(
        { options: { controls: 'none', showNoData: false, labels: { totalUnit: '件' } } },
        { dataTable: { controls: 'both', showNoData: true, labels: { totalCount: '合計', totalUnit: 'records' } } }
      );
      expect(wrapper.findAll('.dwui-data-table-controls')).toHaveLength(0);
      expect(wrapper.find('.dwui-data-table-no-data').exists()).toBe(false);
      expect(wrapper.find('[data-test-total-count]').exists()).toBe(false);
    });

    it('merges the labels of the props and the provided options by property', () => {
      const { wrapper } = mountHost(
        { options: { labels: { totalUnit: '件' } } },
        { dataTable: { labels: { totalCount: '合計', totalUnit: 'records' } } }
      );
      expect(wrapper.find('[data-test-total-count]').text()).toBe('合計3件');
    });
  });

  describe('helpers', () => {
    interface CsvRow {
      id: number;
      name: string;
      amount: string;
      address: { city: string };
    }

    const csvHeaders: DataTableHeader<CsvRow>[] = [
      { id: 'no', label: 'No.', csv: [{ key: '$index' }] },
      { id: 'id', label: 'ID', csv: true },
      { id: 'name', label: () => 'Name', csv: [{ label: 'Full name' }, { key: 'address.city', label: 'City' }, { key: 'x', disabled: true }] },
      { id: 'amount', label: 'Amount', csv: [{ format: (row) => Number(row.amount.replace(/,/g, '')) }] },
      { id: 'hidden', label: 'Hidden' }
    ];

    const csvRow: CsvRow = { id: 1, name: 'Taro', amount: '1,234', address: { city: 'Tokyo' } };
      describe('toDataTableColumns', () => {
        it('replaces a header that has children with its children', () => {
          const columns = toDataTableColumns<CsvRow>([
            { id: 'id', label: 'ID' },
            { id: 'detail', label: 'Detail', children: [{ id: 'name', label: 'Name' }, { id: 'amount', label: 'Amount' }] },
            { id: 'empty', label: 'Empty', children: [] }
          ]);
          expect(columns.map(column => column.id)).toEqual(['id', 'name', 'amount', 'empty']);
        });
      });

      describe('headersToCsvColumns', () => {
        it('takes the csv of the children and ignores the csv of the grouping header', () => {
          const groupedCsvHeaders: DataTableHeader<CsvRow>[] = [
            { id: 'id', label: 'ID', csv: true },
            { id: 'detail', label: 'Detail', csv: true, children: [{ id: 'name', label: 'Name', csv: [{ label: 'Detail Name' }] }, { id: 'amount', label: 'Amount', csv: true }] }
          ];
          expect(headersToCsvColumns(groupedCsvHeaders)).toEqual(['ID', 'Detail Name', 'Amount']);
          expect(rowToCsvColumns(groupedCsvHeaders, csvRow)).toEqual([1, 'Taro', '1,234']);
        });

        it('lists the column names of headers that have csv, resolving label functions', () => {
          expect(headersToCsvColumns(csvHeaders)).toEqual(['No.', 'ID', 'Full name', 'City', 'Amount']);
        });

        it('returns an empty list when no header has csv', () => {
          expect(headersToCsvColumns([{ id: 'a', label: 'A' }])).toEqual([]);
        });
      });

      describe('rowToCsvColumns', () => {
        it('takes values by key, path, format and $index in the same order as the column names', () => {
          expect(rowToCsvColumns(csvHeaders, csvRow, 42)).toEqual([42, 1, 'Taro', 'Tokyo', 1234]);
        });

        it('returns undefined for $index when no row number is given', () => {
          expect(rowToCsvColumns(csvHeaders, csvRow)[0]).toBeUndefined();
        });
      });

      describe('getValueByPath', () => {
        it('follows dots and brackets, and returns undefined when a part is missing', () => {
          const obj = { a: { b: [{ c: 'x' }] } };
          expect(getValueByPath(obj, 'a.b[0].c')).toBe('x');
          expect(getValueByPath(obj, 'a.b.0.c')).toBe('x');
          expect(getValueByPath(obj, 'a.z.c')).toBeUndefined();
          expect(getValueByPath(null, 'a')).toBeUndefined();
        });
      });

      describe('compareValues', () => {
        it('treats null and undefined as the smallest', () => {
          expect(compareValues(null, 'a', 'string')).toBeLessThan(0);
          expect(compareValues('a', undefined, 'string')).toBeGreaterThan(0);
          expect(compareValues(null, undefined, 'string')).toBe(0);
        });

        it('compares numbers after stripping separators', () => {
          expect(compareValues('1,234', '999', 'number')).toBeGreaterThan(0);
          expect(compareValues(10, '9', 'number')).toBeGreaterThan(0);
          expect(compareValues('abc', 1, 'number')).toBeLessThan(0);
        });

        it('compares booleans including their string forms', () => {
          expect(compareValues('true', false, 'boolean')).toBeGreaterThan(0);
          expect(compareValues('0', 'on', 'boolean')).toBeLessThan(0);
        });

        it('compares strings and objects lexically', () => {
          expect(compareValues('a', 'b', 'string')).toBeLessThan(0);
          expect(compareValues({ a: 2 }, { a: 1 }, 'object')).toBeGreaterThan(0);
        });
      });

      describe('stringifyValue', () => {
        it('converts bigint to a string and gives up on circular structures', () => {
          expect(stringifyValue({ id: 9007199254740993n })).toBe('{"id":"9007199254740993"}');
          const circular: Record<string, unknown> = {};
          circular.self = circular;
          expect(stringifyValue(circular)).toBe('');
        });
      });
  });
});
