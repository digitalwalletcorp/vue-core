import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { h } from 'vue';
import { mount, enableAutoUnmount } from '@vue/test-utils';
import IntersectionLazyComponent from '@/intersection-lazy-component.vue';

// happy-dom は IntersectionObserver を持たないので、コンストラクタを差し替えてコールバックを直接呼ぶ
interface FakeObserver {
  callback: IntersectionObserverCallback;
  options: IntersectionObserverInit | undefined;
  observe: ReturnType<typeof vi.fn>;
  disconnect: ReturnType<typeof vi.fn>;
}

describe('IntersectionLazyComponent', () => {
  enableAutoUnmount(afterEach);
  let observers: FakeObserver[];

  beforeEach(() => {
    observers = [];
    vi.stubGlobal('IntersectionObserver', vi.fn((callback: IntersectionObserverCallback, options?: IntersectionObserverInit) => {
      const observer: FakeObserver = { callback, options, observe: vi.fn(), disconnect: vi.fn() };
      observers.push(observer);
      return observer;
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const mountLazy = (props: Record<string, unknown> = {}) => mount(IntersectionLazyComponent, {
    props,
    slots: {
      default: () => h('img', { class: 'content' }),
      placeholder: () => h('span', { class: 'placeholder' }, '...')
    },
    attachTo: document.body
  });

  const intersect = (observer: FakeObserver, isIntersecting: boolean): void => {
    observer.callback([{ isIntersecting } as IntersectionObserverEntry], observer as unknown as IntersectionObserver);
  };

  it('shows the placeholder and observes the root element until it enters the viewport', () => {
    const wrapper = mountLazy();
    expect(wrapper.find('.content').exists()).toBe(false);
    expect(wrapper.find('.placeholder').exists()).toBe(true);
    expect(observers).toHaveLength(1);
    expect(observers[0].observe).toHaveBeenCalledWith(wrapper.element);
    expect(observers[0].options).toEqual({ root: undefined, rootMargin: undefined, threshold: undefined });
  });

  it('renders the contents once it intersects, emits visible, and stops observing', async () => {
    const wrapper = mountLazy();
    intersect(observers[0], false);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.content').exists()).toBe(false);
    expect(wrapper.emitted('emit:visible')).toBeUndefined();

    intersect(observers[0], true);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.content').exists()).toBe(true);
    expect(wrapper.find('.placeholder').exists()).toBe(false);
    expect(wrapper.emitted('emit:visible')).toHaveLength(1);
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);

    // 一度描画したら画面から外れても描画したまま
    intersect(observers[0], false);
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.content').exists()).toBe(true);
  });

  it('passes the observer options through', () => {
    const root = document.createElement('div');
    mountLazy({ root, rootMargin: '200px 0px', threshold: 0.5 });
    expect(observers[0].options).toEqual({ root, rootMargin: '200px 0px', threshold: 0.5 });
  });

  it('observes again when the options change before it intersects', async () => {
    const wrapper = mountLazy();
    const root = document.createElement('div');
    await wrapper.setProps({ root });
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
    expect(observers).toHaveLength(2);
    expect(observers[1].options).toEqual({ root, rootMargin: undefined, threshold: undefined });
    expect(observers[1].observe).toHaveBeenCalledWith(wrapper.element);

    // 描画した後はオプションが変わっても監視しない
    intersect(observers[1], true);
    await wrapper.vm.$nextTick();
    await wrapper.setProps({ rootMargin: '100px' });
    expect(observers).toHaveLength(2);
  });

  it('applies attributes to the root element', () => {
    const wrapper = mountLazy({ class: 'chart', style: 'min-height: 100px' });
    expect(wrapper.classes()).toEqual(['dwui-intersection-lazy-component', 'chart']);
    expect(wrapper.attributes('style')).toBe('min-height: 100px;');
  });

  it('stops observing when unmounted before it intersects', () => {
    const wrapper = mountLazy();
    wrapper.unmount();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
