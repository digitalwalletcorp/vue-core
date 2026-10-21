import { describe, it, expect, afterEach } from 'vitest';
import { nextTick } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import Pagination from '@/internal/pagination.vue';

const mountPagination = (props: Partial<InstanceType<typeof Pagination>['$props']> = {}) => {
  return mount(Pagination, {
    attachTo: document.body,
    props: {
      current: 1,
      totalCount: 200,
      limit: 10,
      maxPagination: 7,
      showPageSelect: true,
      labels: {
        totalCount: 'Total',
        totalUnit: '',
        limit: 'Rows per page',
        noData: 'No data found',
        pageNumber: 'Page',
        downloadPage: 'Download this page',
        downloadAll: 'Download all',
        firstPage: 'First page',
        previousPage: 'Previous page',
        previousPages: 'Previous pages',
        nextPages: 'Next pages',
        nextPage: 'Next page',
        lastPage: 'Last page'
      },
      ...props
    }
  });
};

const pageNumbers = (wrapper: ReturnType<typeof mountPagination>): number[] => {
  return wrapper.findAll('[data-test-pagination-anchor]').map(button => Number(button.text()));
};

describe('Pagination', () => {
  enableAutoUnmount(afterEach);

  it('centers the page numbers on the current page', () => {
    expect(pageNumbers(mountPagination({ current: 11 }))).toEqual([8, 9, 10, 11, 12, 13, 14]);
  });

  it('extends to the other side at the edges', () => {
    expect(pageNumbers(mountPagination({ current: 2 }))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(pageNumbers(mountPagination({ current: 19 }))).toEqual([14, 15, 16, 17, 18, 19, 20]);
  });

  it('shows nothing to click when there is no data', () => {
    const wrapper = mountPagination({ totalCount: 0 });
    expect(pageNumbers(wrapper)).toEqual([]);
    expect(wrapper.find('[data-test-pagination-btn-head]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-test-pagination-btn-next]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('select').attributes('disabled')).toBeDefined();
  });

  it('marks the current page and does not emit when it is clicked', async () => {
    const wrapper = mountPagination({ current: 3 });
    const current = wrapper.find('.dwui-pagination-page.dwui-current');
    expect(current.text()).toBe('3');
    expect(current.attributes('aria-current')).toBe('page');
    await current.trigger('click');
    expect(wrapper.emitted('emit:changePage')).toBeUndefined();
  });

  it('emits the page of the buttons', async () => {
    const wrapper = mountPagination({ current: 5 });
    await wrapper.find('[data-test-pagination-btn-head]').trigger('click');
    await wrapper.find('[data-test-pagination-btn-previous]').trigger('click');
    await wrapper.find('[data-test-pagination-btn-next]').trigger('click');
    await wrapper.find('[data-test-pagination-btn-last]').trigger('click');
    await wrapper.findAll('[data-test-pagination-anchor]')[0].trigger('click');
    expect(wrapper.emitted('emit:changePage')).toEqual([[1], [4], [6], [20], [2]]);
  });

  it('moves to the middle of the next and previous block', async () => {
    const next = mountPagination({ current: 4 });
    expect(next.find('[data-test-pagination-btn-previous-block]').attributes('disabled')).toBeDefined();
    await next.find('[data-test-pagination-btn-next-block]').trigger('click');
    expect(next.emitted('emit:changePage')).toEqual([[11]]);

    const previous = mountPagination({ current: 11 });
    await previous.find('[data-test-pagination-btn-previous-block]').trigger('click');
    expect(previous.emitted('emit:changePage')).toEqual([[4]]);
  });

  it('clips the block at the last page', async () => {
    const wrapper = mountPagination({ current: 11, totalCount: 160 });
    await wrapper.find('[data-test-pagination-btn-next-block]').trigger('click');
    expect(wrapper.emitted('emit:changePage')).toEqual([[13]]);
  });

  it('names the navigation buttons with the labels', () => {
    const wrapper = mountPagination();
    const names = ['head', 'previous', 'previous-block', 'next-block', 'next', 'last'].map(name => wrapper.find(`[data-test-pagination-btn-${name}]`));
    expect(names.map(button => button.attributes('aria-label'))).toEqual(['First page', 'Previous page', 'Previous pages', 'Next pages', 'Next page', 'Last page']);
    expect(names.map(button => button.attributes('title'))).toEqual(['First page', 'Previous page', 'Previous pages', 'Next pages', 'Next page', 'Last page']);
  });

  it('shows the select only with showPageSelect', () => {
    expect(mountPagination({ showPageSelect: false }).find('select').exists()).toBe(false);
    expect(mountPagination().find('select').exists()).toBe(true);
  });

  it('lists every page with its row range in the select while it is hovered or focused, and emits the chosen page', async () => {
    const wrapper = mountPagination({ current: 1, totalCount: 25 });
    expect(wrapper.find('label span').text()).toBe('Page');
    const select = wrapper.find('select');
    const options = () => wrapper.findAll('option').map(option => option.text());
    expect(options()).toEqual(['1 (1 - 10)']);

    await select.trigger('pointerenter');
    expect(options()).toEqual(['1 (1 - 10)', '2 (11 - 20)', '3 (21 - 25)']);
    await select.trigger('pointerleave');
    expect(options()).toEqual(['1 (1 - 10)']);

    (select.element as HTMLSelectElement).focus();
    await nextTick();
    expect(options()).toHaveLength(3);
    await select.trigger('pointerleave');
    expect(options()).toHaveLength(3);
    (select.element as HTMLSelectElement).value = '3';
    await select.trigger('change');
    expect(wrapper.emitted('emit:changePage')).toEqual([[3]]);

    await select.trigger('blur');
    expect(options()).toEqual(['1 (1 - 10)']);
  });
});
