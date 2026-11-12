import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { closeAllSnackbars, showSnackbar as showSnackbarOriginal, useSnackbar } from '@/helpers/snackbar';
import type { ShowSnackbarOptions, SnackbarHandle } from '@/helpers/snackbar';
import type { LabelText } from '@/helpers/label';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { VueCoreOptions } from '@/helpers/vue-core-options';

// 閉じるアニメーションの終了(after-leave)まで進める
const waitForLeave = async (): Promise<void> => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
};

// 表示領域はモジュールの中で保持されるため、テストごとに閉じられるようハンドルを覚えておく
const handles: SnackbarHandle[] = [];
const showSnackbar = (message: LabelText, options?: ShowSnackbarOptions): SnackbarHandle => {
  const handle = showSnackbarOriginal(message, options);
  handles.push(handle);
  return handle;
};

const containers = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('.dwui-snackbar-container')];
const snackbars = (container?: Element): HTMLElement[] => [...(container ?? document.body).querySelectorAll<HTMLElement>('.dwui-snackbar')];
// 閉じるアニメーション中の要素を除いた、表示中の snackbar
const shownSnackbars = (): HTMLElement[] => snackbars().filter((element) => !element.classList.contains('dwui-snackbar-fade-leave-active'));

describe('Snackbar', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  afterEach(async () => {
    vi.useRealTimers();
    for (const handle of handles.splice(0)) {
      handle.close();
    }
    await waitForLeave();
  });

  describe('showSnackbar', () => {
    it('renders the message, the title, the label and the timestamp in an container at the end of body', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      showSnackbar('Saved', {
        title: 'Member Info',
        label: 'Update',
        timezone: 'Asia/Tokyo'
      });
      await nextTick();
      const [container] = containers();
      expect(container.parentElement!.parentElement).toBe(document.body);
      expect(container.getAttribute('role')).toBe('status');
      const [snackbar] = snackbars(container);
      expect(snackbar.tagName).toBe('BUTTON');
      expect(snackbar.title).toBe('Saved');
      expect(snackbar.querySelector('.dwui-snackbar-title')!.textContent!.trim()).toBe('Member Info');
      expect(snackbar.querySelector('.dwui-snackbar-label')!.textContent!.trim()).toBe('Update');
      expect(snackbar.querySelector('.dwui-snackbar-message')!.textContent!.trim()).toBe('Saved');
      expect(snackbar.querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-04 10:02:03+09:00');
    });

    it('leaves out the header when the title and the label are not given', async () => {
      showSnackbar('Saved');
      await nextTick();
      const [snackbar] = snackbars();
      expect(snackbar.querySelector('.dwui-snackbar-header')).toBeNull();
    });

    it('calls the functions of the message, the title, the label and clearLabel on every render', async () => {
      const locale = ref('en');
      const texts: Record<string, Record<string, string>> = {
        en: { message: 'Saved', title: 'Member Info', label: 'Update', clear: 'Clear all' },
        ja: { message: '保存しました', title: '会員情報', label: '更新', clear: 'すべて消す' }
      };
      showSnackbar(() => texts[locale.value].message, {
        title: () => texts[locale.value].title,
        label: () => texts[locale.value].label,
        clearable: true,
        clearLabel: () => texts[locale.value].clear
      });
      await nextTick();
      const [container] = containers();
      const [snackbar] = snackbars(container);
      expect(snackbar.title).toBe('Saved');
      expect(snackbar.querySelector('.dwui-snackbar-message')!.textContent!.trim()).toBe('Saved');
      expect(snackbar.querySelector('.dwui-snackbar-title')!.textContent!.trim()).toBe('Member Info');
      expect(snackbar.querySelector('.dwui-snackbar-label')!.textContent!.trim()).toBe('Update');
      expect(container.querySelector('.dwui-snackbar-clear-button')!.getAttribute('aria-label')).toBe('Clear all');
      locale.value = 'ja';
      await nextTick();
      expect(snackbar.title).toBe('保存しました');
      expect(snackbar.querySelector('.dwui-snackbar-message')!.textContent!.trim()).toBe('保存しました');
      expect(snackbar.querySelector('.dwui-snackbar-title')!.textContent!.trim()).toBe('会員情報');
      expect(snackbar.querySelector('.dwui-snackbar-label')!.textContent!.trim()).toBe('更新');
      expect(container.querySelector('.dwui-snackbar-clear-button')!.getAttribute('aria-label')).toBe('すべて消す');
    });

    it('adds the container to the page before the snackbar so that it is announced', async () => {
      showSnackbar('Saved');
      expect(containers()).toHaveLength(1);
      expect(snackbars()).toHaveLength(0);
      await nextTick();
      expect(snackbars()).toHaveLength(1);
    });

    it('places the container at the bottom center and overlaps the snackbars by default', async () => {
      showSnackbar('Saved');
      await nextTick();
      const [container] = containers();
      expect(container.classList).toContain('dwui-snackbar-container-bottom');
      expect(container.classList).toContain('dwui-snackbar-container-center');
      expect(container.classList).toContain('dwui-snackbar-container-overlap');
    });

    it('puts the newest snackbar last so that it is in front when overlapping', async () => {
      showSnackbar('first');
      showSnackbar('second');
      await nextTick();
      const [container] = containers();
      expect(container.lastElementChild!.getAttribute('title')).toBe('second');
    });

    it('stacks the snackbars vertically with column', async () => {
      showSnackbar('Saved', { direction: 'column' });
      await nextTick();
      const [container] = containers();
      expect(container.classList).toContain('dwui-snackbar-container-column');
    });

    it('sets the classes of placement and direction on the container', async () => {
      showSnackbar('Saved', {
        placement: 'top-end',
        direction: 'row'
      });
      await nextTick();
      const [container] = containers();
      expect(container.classList).toContain('dwui-snackbar-container-top');
      expect(container.classList).toContain('dwui-snackbar-container-end');
      expect(container.classList).toContain('dwui-snackbar-container-row');
    });

    it('adds snackbars of the same placement and direction to the end of the same container', async () => {
      showSnackbar('first', { placement: 'bottom-start' });
      showSnackbar('second', { placement: 'bottom-start' });
      await nextTick();
      expect(containers()).toHaveLength(1);
      expect(snackbars().map((element) => element.title)).toEqual(['first', 'second']);
    });

    it('opens another container for another placement or direction', async () => {
      showSnackbar('first', { placement: 'bottom-start' });
      showSnackbar('second', {
        placement: 'bottom-start',
        direction: 'row'
      });
      showSnackbar('third', { placement: 'bottom-end' });
      await nextTick();
      expect(containers()).toHaveLength(3);
    });

    it('adds the class and the style to the snackbar', async () => {
      showSnackbar('Saved', {
        class: 'operation',
        style: { width: '170px' }
      });
      await nextTick();
      const [snackbar] = snackbars();
      expect(snackbar.classList).toContain('operation');
      expect(snackbar.style.width).toBe('170px');
    });

    it('closes the snackbar when it is clicked and removes the container after the last one leaves', async () => {
      showSnackbar('Saved');
      await nextTick();
      snackbars()[0].click();
      await waitForLeave();
      expect(snackbars()).toHaveLength(0);
      expect(containers()).toHaveLength(0);
      expect(document.body.children).toHaveLength(0);
    });

    it('keeps the container while another snackbar is shown in it', async () => {
      showSnackbar('first');
      showSnackbar('second');
      await nextTick();
      snackbars()[0].click();
      await waitForLeave();
      expect(containers()).toHaveLength(1);
      expect(snackbars().map((element) => element.title)).toEqual(['second']);
    });

    it('closes the snackbar with the returned handle', async () => {
      const handle = showSnackbar('Saved');
      await nextTick();
      handle.close();
      await waitForLeave();
      expect(snackbars()).toHaveLength(0);
    });

    it('closes the snackbar after the duration', async () => {
      showSnackbar('Saved', { duration: 20 });
      await nextTick();
      expect(snackbars()).toHaveLength(1);
      await new Promise((resolve) => setTimeout(resolve, 30));
      await waitForLeave();
      expect(snackbars()).toHaveLength(0);
    });

    it('opens a new container when a snackbar is shown after the container is removed', async () => {
      const handle = showSnackbar('first');
      await nextTick();
      handle.close();
      await waitForLeave();
      showSnackbar('second');
      await nextTick();
      expect(containers()).toHaveLength(1);
      expect(snackbars().map((element) => element.title)).toEqual(['second']);
    });
  });

  describe('timestamp', () => {
    const timestampOf = (): string | null => snackbars()[0].querySelector('.dwui-snackbar-timestamp')?.textContent?.trim() ?? null;

    it('shows the current time in UTC when timezone is not given or empty', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      showSnackbar('first');
      showSnackbar('second', { timezone: '' });
      await nextTick();
      expect(snackbars().map((element) => element.querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()))
        .toEqual(['2026-11-04 01:02:03+00:00', '2026-11-04 01:02:03+00:00']);
    });

    it('shows the current time in the given timezone', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      showSnackbar('Saved', { timezone: 'America/Los_Angeles' });
      await nextTick();
      expect(timestampOf()).toBe('2026-11-03 17:02:03-08:00');
    });

    it('leaves out the time when timezone is false', async () => {
      showSnackbar('Saved', { timezone: false });
      await nextTick();
      expect(timestampOf()).toBeNull();
    });

    it('throws RangeError without opening a container for an unknown timezone', () => {
      expect(() => showSnackbar('Saved', { timezone: 'Mars/Olympus' })).toThrow(RangeError);
      expect(containers()).toHaveLength(0);
    });
  });

  describe('useSnackbar', () => {
    const mountWithOptions = (options: VueCoreOptions | undefined, show: (showSnackbar: typeof showSnackbarOriginal) => void) => {
      return mount(defineComponent({
        setup() {
          const { showSnackbar } = useSnackbar();
          return () => h('button', { onClick: () => show((message, options) => { handles.push(showSnackbar(message, options)); return handles[handles.length - 1]; }) });
        }
      }), {
        global: {
          provide: options ? { [vueCoreOptionsKey as symbol]: options } : {},
          // test-utils の既定の stub が TransitionGroup を置き換えると、閉じた snackbar の after-leave が発火せず表示領域が残る
          stubs: { 'transition-group': false }
        }
      });
    };

    it('uses the timezone of vueCoreOptionsKey when the call does not give one', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      const wrapper = mountWithOptions({ snackbar: { timezone: 'Asia/Tokyo' } }, (show) => show('Saved'));
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-04 10:02:03+09:00');
    });

    it('prefers the timezone given to the call', async () => {
      const wrapper = mountWithOptions({ snackbar: { timezone: 'Asia/Tokyo' } }, (show) => show('Saved', { timezone: false }));
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')).toBeNull();
    });

    it('reads the timezone each time so that a function is followed', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      let timezone = 'Asia/Tokyo';
      const wrapper = mountWithOptions({ snackbar: { timezone: () => timezone } }, (show) => show('Saved'));
      await wrapper.find('button').trigger('click');
      timezone = 'Asia/Kolkata';
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(snackbars().map((element) => element.querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()))
        .toEqual(['2026-11-04 10:02:03+09:00', '2026-11-04 06:32:03+05:30']);
    });

    it('reads the timezone each time so that a ref is followed', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      const timezone = ref<string | false>('Asia/Tokyo');
      const wrapper = mountWithOptions({ snackbar: { timezone } }, (show) => show('Saved'));
      await wrapper.find('button').trigger('click');
      timezone.value = false;
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(snackbars().map((element) => element.querySelector('.dwui-snackbar-timestamp')?.textContent?.trim()))
        .toEqual(['2026-11-04 10:02:03+09:00', undefined]);
    });

    it('shows the time in UTC when vueCoreOptionsKey is not provided', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-04T01:02:03Z'), toFake: ['Date'] });
      const wrapper = mountWithOptions(undefined, (show) => show('Saved'));
      await wrapper.find('button').trigger('click');
      await nextTick();
      expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-04 01:02:03+00:00');
    });

    it('throws when called outside setup', () => {
      expect(() => useSnackbar()).toThrow('useSnackbar() must be called inside setup().');
    });
  });

  describe('clear button', () => {
    it('is not shown when no snackbar is clearable', async () => {
      showSnackbar('Saved');
      await nextTick();
      expect(document.body.querySelector('.dwui-snackbar-clear-button')).toBeNull();
    });

    it('is shown at the start of the container while a clearable snackbar is shown', async () => {
      showSnackbar('first');
      showSnackbar('second', { clearable: true });
      await nextTick();
      const [container] = containers();
      const button = container.firstElementChild as HTMLElement;
      expect(button.classList).toContain('dwui-snackbar-clear-button');
      expect(button.getAttribute('aria-label')).toBe('Clear all');
    });

    it('uses the clear label of the newest clearable snackbar', async () => {
      showSnackbar('first', {
        clearable: true,
        clearLabel: 'Old'
      });
      showSnackbar('second', {
        clearable: true,
        clearLabel: 'New'
      });
      showSnackbar('third', { clearLabel: 'Ignored' });
      await nextTick();
      const button = document.body.querySelector('.dwui-snackbar-clear-button')!;
      expect(button.getAttribute('aria-label')).toBe('New');
      expect(button.getAttribute('title')).toBe('New');
    });

    it('closes every snackbar in the container one by one from the oldest', async () => {
      vi.useFakeTimers();
      showSnackbar('first', { clearable: true });
      showSnackbar('second');
      showSnackbar('third');
      await nextTick();
      (document.body.querySelector('.dwui-snackbar-clear-button') as HTMLElement).click();

      await vi.advanceTimersByTimeAsync(0);
      expect(shownSnackbars().map((element) => element.title)).toEqual(['second', 'third']);
      await vi.advanceTimersByTimeAsync(50);
      expect(shownSnackbars().map((element) => element.title)).toEqual(['third']);
      await vi.advanceTimersByTimeAsync(50);
      expect(shownSnackbars()).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1000);
      expect(containers()).toHaveLength(0);
    });

    it('closes only the snackbars in its own container', async () => {
      showSnackbar('operation', {
        placement: 'bottom-start',
        direction: 'row',
        clearable: true
      });
      showSnackbar('notice');
      await nextTick();
      (document.body.querySelector('.dwui-snackbar-clear-button') as HTMLElement).click();
      await new Promise((resolve) => setTimeout(resolve, 10));
      await waitForLeave();
      expect(snackbars().map((element) => element.title)).toEqual(['notice']);
    });
  });

  describe('closeAllSnackbars', () => {
    it('closes every snackbar in every container one by one from the oldest', async () => {
      vi.useFakeTimers();
      showSnackbar('first');
      showSnackbar('second');
      showSnackbar('top', { placement: 'top' });
      await nextTick();
      closeAllSnackbars();

      await vi.advanceTimersByTimeAsync(0);
      expect(shownSnackbars().map((element) => element.title)).toEqual(['second']);
      await vi.advanceTimersByTimeAsync(50);
      expect(shownSnackbars()).toHaveLength(0);
      await vi.advanceTimersByTimeAsync(1000);
      expect(containers()).toHaveLength(0);
    });

    it('closes the snackbars with clear as the reason', async () => {
      const onClose = vi.fn();
      showSnackbar('Saved', { onClose });
      closeAllSnackbars();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(onClose).toHaveBeenCalledExactlyOnceWith('clear');
    });
  });

  describe('onClose', () => {
    it('is called with click when the snackbar is clicked', async () => {
      const onClose = vi.fn();
      showSnackbar('Saved', { onClose });
      await nextTick();
      snackbars()[0].click();
      expect(onClose).toHaveBeenCalledExactlyOnceWith('click');
    });

    it('is called with duration when the duration has passed', async () => {
      const onClose = vi.fn();
      showSnackbar('Saved', {
        duration: 20,
        onClose
      });
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(onClose).toHaveBeenCalledExactlyOnceWith('duration');
    });

    it('is called with clear when the clear button is clicked', async () => {
      const onClose = vi.fn();
      showSnackbar('Saved', {
        clearable: true,
        onClose
      });
      await nextTick();
      (document.body.querySelector('.dwui-snackbar-clear-button') as HTMLElement).click();
      await new Promise((resolve) => setTimeout(resolve, 10));
      expect(onClose).toHaveBeenCalledExactlyOnceWith('clear');
    });

    it('is called with handle when the handle closes the snackbar', () => {
      const onClose = vi.fn();
      const handle = showSnackbar('Saved', { onClose });
      handle.close();
      expect(onClose).toHaveBeenCalledExactlyOnceWith('handle');
    });

    it('is called only once when the snackbar is closed twice', async () => {
      const onClose = vi.fn();
      const handle = showSnackbar('Saved', {
        duration: 20,
        onClose
      });
      handle.close();
      handle.close();
      await new Promise((resolve) => setTimeout(resolve, 30));
      expect(onClose).toHaveBeenCalledExactlyOnceWith('handle');
    });
  });
});
