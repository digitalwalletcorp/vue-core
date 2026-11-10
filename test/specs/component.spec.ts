import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import type { ComponentInternalInstance } from 'vue';
import { mount } from '@vue/test-utils';
import { findElement, findElementIndex, findFirstFocusable, getComponentTrace } from '@/helpers/component';

describe('findElement', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns the element at once when it already exists', async () => {
    document.body.innerHTML = '<p id="target"></p>';
    const finder = vi.fn(() => document.getElementById('target'));
    await expect(findElement(finder)).resolves.toBe(document.getElementById('target'));
    expect(finder).toHaveBeenCalledTimes(1);
  });

  it('waits until the element is added and returns it', async () => {
    const promise = findElement(() => document.querySelector('.row'));
    const row = document.createElement('div');
    row.className = 'row';
    document.body.appendChild(row);
    await expect(promise).resolves.toBe(row);
  });

  it('calls the finder again when an attribute changes', async () => {
    document.body.innerHTML = '<div id="box" hidden></div>';
    const box = document.getElementById('box')!;
    const promise = findElement(() => (box.hasAttribute('hidden') ? null : box));
    box.removeAttribute('hidden');
    await expect(promise).resolves.toBe(box);
  });

  it('waits for an element rendered by Vue', async () => {
    const show = ref(false);
    const wrapper = mount(defineComponent({
      setup: () => () => h('table', [h('tbody', show.value ? [h('tr', { class: 'first' })] : [])])
    }), { attachTo: document.body });
    const table = wrapper.element as HTMLTableElement;
    const promise = findElement(() => table.querySelector<HTMLTableRowElement>('tr.first'), { root: table });
    show.value = true;
    const tr = await promise;
    expect(tr?.tagName).toBe('TR');
    wrapper.unmount();
  });

  it('returns null after the timeout and stops watching', async () => {
    vi.useFakeTimers();
    const finder = vi.fn(() => document.querySelector('.never'));
    const promise = findElement(finder, { timeout: 500 });
    vi.advanceTimersByTime(500);
    await expect(promise).resolves.toBeNull();
    const called = finder.mock.calls.length;
    document.body.appendChild(document.createElement('span'));
    await nextTick();
    expect(finder).toHaveBeenCalledTimes(called);
  });

  it('watches only inside the root', async () => {
    vi.useFakeTimers();
    document.body.innerHTML = '<div id="root"></div><div id="outside"></div>';
    const finder = vi.fn(() => document.querySelector('#outside > span'));
    const promise = findElement(finder, { root: document.getElementById('root')!, timeout: 100 });
    document.getElementById('outside')!.appendChild(document.createElement('span'));
    await Promise.resolve();
    expect(finder).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(100);
    await expect(promise).resolves.toBeNull();
  });

  it('rejects when the finder throws while watching', async () => {
    let count = 0;
    const promise = findElement(() => {
      count++;
      if (1 < count) {
        throw new Error('failed');
      }
      return null;
    });
    document.body.appendChild(document.createElement('div'));
    await expect(promise).rejects.toThrow('failed');
  });
});

describe('findElementIndex', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <ul id="list">
        <li data-id="a"></li>
        <li data-id="b"></li>
        <li data-id="c"></li>
      </ul>
      <li data-id="z"></li>`;
  });

  it('returns the position among the elements that match the selector', () => {
    expect(findElementIndex(document.getElementById('list'), 'li', 'data-id', 'b')).toBe(1);
  });

  it('returns -1 when no element has the value', () => {
    expect(findElementIndex(document.getElementById('list'), 'li', 'data-id', 'z')).toBe(-1);
  });

  it('searches document.body when root is omitted', () => {
    expect(findElementIndex(undefined, 'li', 'data-id', 'z')).toBe(3);
    expect(findElementIndex(null, 'li', 'data-id', 'a')).toBe(0);
  });

  it('accepts any CSS selector', () => {
    expect(findElementIndex(document.body, 'ul > li', 'data-id', 'c')).toBe(2);
  });
});

describe('findFirstFocusable', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  const first = (html: string) => {
    document.body.innerHTML = `<div id="root">${html}</div>`;
    return findFirstFocusable(document.getElementById('root'))?.id ?? null;
  };

  it('returns the first element that can be operated', () => {
    expect(first('<span id="s"></span><input id="i"><button id="b"></button>')).toBe('i');
  });

  it('skips disabled and read-only fields', () => {
    expect(first('<button id="b1" disabled></button><input id="i1" readonly><textarea id="t1" disabled></textarea><select id="s1"></select>')).toBe('s1');
  });

  it('skips hidden inputs', () => {
    expect(first('<input id="h" type="hidden"><input id="i">')).toBe('i');
  });

  it('accepts links with href, including javascript:void(0)', () => {
    expect(first('<a id="no-href"></a><a id="js" href="javascript:void(0)"></a>')).toBe('js');
  });

  it('accepts tabindex and contenteditable but not tabindex="-1"', () => {
    expect(first('<div id="minus" tabindex="-1"></div><div id="zero" tabindex="0"></div>')).toBe('zero');
    expect(first('<div id="off" contenteditable="false"></div><div id="on" contenteditable="true"></div>')).toBe('on');
  });

  it('skips elements marked aria-disabled or inside a disabled fieldset', () => {
    expect(first('<a id="a" href="#" aria-disabled="true"></a><div aria-disabled="true"><button id="b"></button></div><fieldset disabled><input id="f"></fieldset><input id="ok">')).toBe('ok');
  });

  it('skips elements that are not visible', () => {
    document.body.innerHTML = '<div id="root"><button id="hidden"></button><button id="shown"></button></div>';
    const hidden = document.getElementById('hidden')!;
    hidden.checkVisibility = () => false;
    expect(findFirstFocusable(document.getElementById('root'))?.id).toBe('shown');
  });

  it('returns null when there is no root or nothing to focus', () => {
    expect(findFirstFocusable(null)).toBeNull();
    expect(findFirstFocusable(undefined)).toBeNull();
    expect(first('<span></span>')).toBeNull();
  });
});

describe('getComponentTrace', () => {
  const Child = defineComponent({
    __name: 'ChildItem',
    props: { label: String, count: Number },
    setup: () => () => h('span')
  });
  (Child as { __file?: string }).__file = '/src/components/ChildItem.vue';
  const Parent = defineComponent({
    name: 'ParentList',
    props: { items: Array },
    setup: () => () => h(Child, { label: 'x' })
  });

  it('lists the components from the instance up to the root', () => {
    const wrapper = mount(Parent, { props: { items: [] } });
    const child = wrapper.findComponent(Child);
    const trace = getComponentTrace(child.vm);
    expect(trace[0]).toEqual({ name: 'ChildItem', file: '/src/components/ChildItem.vue', propKeys: ['label', 'count'] });
    expect(trace[1]).toEqual({ name: 'ParentList', file: undefined, propKeys: ['items'] });
    expect(trace.length).toBeGreaterThanOrEqual(2);
  });

  it('accepts an internal instance as well as a public instance', () => {
    const wrapper = mount(Parent, { props: { items: [] } });
    const vm = wrapper.findComponent(Child).vm;
    const internal = vm.$ as ComponentInternalInstance;
    expect(getComponentTrace(internal)).toEqual(getComponentTrace(vm));
  });

  it('returns an empty array for null', () => {
    expect(getComponentTrace(null)).toEqual([]);
  });
});
