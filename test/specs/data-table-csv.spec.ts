import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import { flushPromises, mount, enableAutoUnmount } from '@vue/test-utils';
import { dataTableToCsv, downloadDataTableAll, downloadDataTablePage, useDataTableDownload } from '@/helpers/data-table';
import type { DataTableHeader, DownloadDataTableAllOptions } from '@/helpers/data-table';
import { closeAllSnackbars } from '@/helpers/snackbar';
import { vueCoreOptionsKey } from '@/helpers/vue-core-options';
import type { VueCoreOptions } from '@/helpers/vue-core-options';

// ブラウザのダウンロードは起こせないため、保存に渡されたファイル名と内容を記録する
const saved: { filename: string; blob: Blob }[] = [];
vi.mock('@/helpers/file', () => ({
  saveFile: vi.fn((filename: string, blob: Blob) => {
    saved.push({ filename, blob });
    return Promise.resolve();
  })
}));

interface Row {
  id: number;
  name: string;
  memo?: string | null;
  address: { city: string };
}

const headers: DataTableHeader<Row>[] = [
  { id: 'no', label: 'No.', csv: [{ key: '$index' }] },
  { id: 'id', label: 'ID', csv: true },
  { id: 'name', label: () => 'Name', csv: [{ label: 'Full name' }, { key: 'address.city', label: 'City' }] },
  { id: 'memo', label: 'Memo', csv: true },
  { id: 'hidden', label: 'Hidden' }
];

const rows: Row[] = [
  { id: 1, name: 'Taro', memo: 'plain', address: { city: 'Tokyo' } },
  { id: 2, name: 'Hanako', memo: null, address: { city: 'Osaka' } }
];

// BOM を除いて文字列に戻す
const decode = async (blob: Blob, encoding: 'utf-16le' | 'utf-8'): Promise<string> => {
  return new TextDecoder(encoding).decode(await blob.arrayBuffer());
};

const findDialogButton = (name: string): HTMLButtonElement | null => document.body.querySelector<HTMLButtonElement>(`.dwui-modal-dialog-button-${name}`);
const snackbars = (): HTMLElement[] => [...document.body.querySelectorAll<HTMLElement>('.dwui-snackbar')];

// 閉じるアニメーションの終了(after-leave)まで進める
const waitForLeave = async (): Promise<void> => {
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 50));
  await flushPromises();
};

describe('DataTable CSV download', () => {
  enableAutoUnmount(afterEach);

  beforeEach(() => {
    document.body.innerHTML = '';
    saved.splice(0);
  });

  afterEach(async () => {
    closeAllSnackbars();
    await waitForLeave();
  });

  describe('dataTableToCsv', () => {
    it('puts the column names on the first line and numbers the rows from the current page, separated by tabs and CRLF', () => {
      expect(dataTableToCsv(rows, { headers, current: 3, limit: 10 })).toBe(
        'No.\tID\tFull name\tCity\tMemo\r\n'
        + '21\t1\tTaro\tTokyo\tplain\r\n'
        + '22\t2\tHanako\tOsaka\t\r\n'
      );
    });

    it('numbers the rows from 1 when current and limit are omitted', () => {
      expect(dataTableToCsv(rows, { headers }).split('\r\n')[1]).toBe('1\t1\tTaro\tTokyo\tplain');
    });

    it('quotes a value that contains the delimiter, a double quote or a line break, doubling the quotes inside', () => {
      const tricky: Row[] = [{ id: 3, name: 'A\tB', memo: 'say "hi"\nbye', address: { city: 'Nagoya' } }];
      expect(dataTableToCsv(tricky, { headers }).split('\r\n')[1]).toBe('1\t3\t"A\tB"\tNagoya\t"say ""hi""\nbye"');
    });

    it('uses the given delimiter and quotes values that contain it', () => {
      const tricky: Row[] = [{ id: 3, name: 'A,B', address: { city: 'Nagoya' } }];
      expect(dataTableToCsv(tricky, { headers }, { delimiter: ',' })).toBe(
        'No.,ID,Full name,City,Memo\r\n'
        + '1,3,"A,B",Nagoya,\r\n'
      );
    });

    it('passes every cell value of the rows through formatValue', () => {
      const csv = dataTableToCsv(rows, { headers }, { formatValue: (value) => typeof value === 'string' ? value.toUpperCase() : value });
      expect(csv.split('\r\n')[0]).toBe('No.\tID\tFull name\tCity\tMemo');
      expect(csv.split('\r\n')[1]).toBe('1\t1\tTARO\tTOKYO\tPLAIN');
    });

    it('rejects an empty delimiter, a double quote and a line break', () => {
      expect(() => dataTableToCsv(rows, { headers }, { delimiter: '' })).toThrow(RangeError);
      expect(() => dataTableToCsv(rows, { headers }, { delimiter: '"' })).toThrow(RangeError);
      expect(() => dataTableToCsv(rows, { headers }, { delimiter: '\n' })).toThrow(RangeError);
    });
  });

  describe('downloadDataTablePage', () => {
    it('saves the CSV as UTF-16 with a BOM by default', async () => {
      await downloadDataTablePage('page.csv', rows, { headers, current: 2, limit: 5 });
      expect(saved).toHaveLength(1);
      expect(saved[0].filename).toBe('page.csv');
      expect(saved[0].blob.type).toBe('text/csv;charset=utf-16');
      const bytes = new Uint8Array(await saved[0].blob.arrayBuffer());
      expect([bytes[0], bytes[1]]).toEqual([0xFF, 0xFE]);
      expect(await decode(saved[0].blob, 'utf-16le')).toBe(dataTableToCsv(rows, { headers, current: 2, limit: 5 }));
    });

    it('saves the CSV as UTF-8 with a BOM when encoding is utf-8', async () => {
      await downloadDataTablePage('page.csv', rows, { headers }, { encoding: 'utf-8', delimiter: ',' });
      expect(saved[0].blob.type).toBe('text/csv;charset=utf-8');
      const bytes = new Uint8Array(await saved[0].blob.arrayBuffer());
      expect([bytes[0], bytes[1], bytes[2]]).toEqual([0xEF, 0xBB, 0xBF]);
      expect(await decode(saved[0].blob, 'utf-8')).toBe(dataTableToCsv(rows, { headers }, { delimiter: ',' }));
    });
  });

  describe('downloadDataTableAll', () => {
    it('accepts an array, a promise and a function, and numbers the rows from 1', async () => {
      await downloadDataTableAll('all.csv', rows, { headers, current: 3, limit: 10 } as { headers: DataTableHeader<Row>[] }, { progress: false });
      await downloadDataTableAll('all.csv', Promise.resolve(rows), { headers }, { progress: false });
      await downloadDataTableAll('all.csv', () => rows, { headers }, { progress: false });
      await downloadDataTableAll('all.csv', () => Promise.resolve(rows), { headers }, { progress: false });
      expect(saved).toHaveLength(4);
      for (const { blob } of saved) {
        expect(await decode(blob, 'utf-16le')).toBe(dataTableToCsv(rows, { headers }));
      }
    });

    it('shows a snackbar while loading, with the given message and timezone', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-10T01:02:03Z'), toFake: ['Date'] });
      try {
        await downloadDataTableAll('all.csv', rows, { headers }, { progress: 'Loading...', timezone: 'Asia/Tokyo' });
        expect(snackbars()).toHaveLength(1);
        expect(snackbars()[0].textContent).toContain('Loading...');
        expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-10 10:02:03+09:00');
      } finally {
        vi.useRealTimers();
      }
    });

    it('shows the default message in UTC when progress and timezone are omitted', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-10T01:02:03Z'), toFake: ['Date'] });
      try {
        await downloadDataTableAll('all.csv', rows, { headers });
        expect(snackbars()[0].textContent).toContain('Downloading all data. Please wait a moment.');
        expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-10 01:02:03+00:00');
      } finally {
        vi.useRealTimers();
      }
    });

    it('calls progress and confirmMessage when they are functions, each time they are shown', async () => {
      let language = 'en';
      const messages: Record<string, { progress: string; confirm: string }> = {
        en: { progress: 'Loading all rows', confirm: 'Heavy. Continue?' },
        ja: { progress: '全件を取得しています', confirm: '時間がかかります。続けますか?' }
      };
      const options: DownloadDataTableAllOptions = { confirm: true, confirmMessage: () => messages[language].confirm, progress: () => messages[language].progress };
      for (const current of ['en', 'ja']) {
        language = current;
        const promise = downloadDataTableAll('all.csv', rows, { headers }, options);
        await nextTick();
        expect(document.body.querySelector('.dwui-modal-dialog')!.textContent).toContain(messages[current].confirm);
        findDialogButton('yes')!.click();
        await promise;
        expect(snackbars().at(-1)!.textContent).toContain(messages[current].progress);
      }
      expect(saved).toHaveLength(2);
    });

    it('does not show a snackbar when progress is false', async () => {
      await downloadDataTableAll('all.csv', rows, { headers }, { progress: false });
      expect(snackbars()).toHaveLength(0);
    });

    it('asks for confirmation when confirm is true and saves nothing when the answer is no', async () => {
      const promise = downloadDataTableAll('all.csv', rows, { headers }, { confirm: true, progress: false });
      await nextTick();
      expect(document.body.querySelector('.dwui-modal-dialog')!.textContent).toContain('This may take a while. Do you want to continue?');
      findDialogButton('no')!.click();
      await promise;
      expect(saved).toHaveLength(0);
    });

    it('saves after the answer yes, using confirmMessage as the text of the dialog', async () => {
      const promise = downloadDataTableAll('all.csv', rows, { headers }, { confirm: true, confirmMessage: 'Heavy load. Continue?', progress: false });
      await nextTick();
      expect(document.body.querySelector('.dwui-modal-dialog')!.textContent).toContain('Heavy load. Continue?');
      findDialogButton('yes')!.click();
      await promise;
      expect(saved).toHaveLength(1);
    });

    it('uses a string confirm as the text of the dialog, and calls a function confirm to decide', async () => {
      const promise = downloadDataTableAll('all.csv', rows, { headers }, { confirm: () => 'Over 1,000 rows. Continue?', confirmMessage: 'unused', progress: false });
      await nextTick();
      expect(document.body.querySelector('.dwui-modal-dialog')!.textContent).toContain('Over 1,000 rows. Continue?');
      findDialogButton('yes')!.click();
      await promise;
      expect(saved).toHaveLength(1);
    });

    it('does not ask when confirm is false, omitted or a function that returns false', async () => {
      await downloadDataTableAll('all.csv', rows, { headers }, { confirm: false, progress: false });
      await downloadDataTableAll('all.csv', rows, { headers }, { confirm: () => false, progress: false });
      await downloadDataTableAll('all.csv', rows, { headers }, { progress: false });
      expect(findDialogButton('yes')).toBeNull();
      expect(saved).toHaveLength(3);
    });
  });

  describe('useDataTableDownload', () => {
    const mountWithOptions = (options: VueCoreOptions | undefined, run: (download: ReturnType<typeof useDataTableDownload>) => Promise<void>) => {
      let result: Promise<void> | undefined;
      const wrapper = mount(defineComponent({
        setup() {
          const download = useDataTableDownload();
          return () => h('button', { onClick: () => { result = run(download); } });
        }
      }), {
        global: {
          provide: options ? { [vueCoreOptionsKey as symbol]: options } : {},
          stubs: { 'transition-group': false }
        }
      });
      return {
        wrapper,
        click: async (): Promise<void> => {
          await wrapper.find('button').trigger('click');
          await result;
        }
      };
    };

    it('uses the csv options of vueCoreOptionsKey as the defaults of downloadDataTablePage', async () => {
      const { click } = mountWithOptions({ csv: { delimiter: ',', encoding: 'utf-8', formatValue: (value) => typeof value === 'string' ? value.toUpperCase() : value } },
        ({ downloadDataTablePage }) => downloadDataTablePage('page.csv', rows, { headers }));
      await click();
      expect(saved[0].blob.type).toBe('text/csv;charset=utf-8');
      expect((await decode(saved[0].blob, 'utf-8')).split('\r\n')[1]).toBe('1,1,TARO,TOKYO,PLAIN');
    });

    it('uses the csv options and the snackbar timezone of vueCoreOptionsKey as the defaults of downloadDataTableAll', async () => {
      vi.useFakeTimers({ now: new Date('2026-11-10T01:02:03Z'), toFake: ['Date'] });
      try {
        const timezone = ref('Asia/Tokyo');
        const { click } = mountWithOptions({ csv: { delimiter: ',', progress: 'Loading all rows', confirmMessage: 'Heavy. Continue?' }, snackbar: { timezone } },
          ({ downloadDataTableAll }) => downloadDataTableAll('all.csv', rows, { headers }));
        await click();
        expect(snackbars()[0].textContent).toContain('Loading all rows');
        expect(snackbars()[0].querySelector('.dwui-snackbar-timestamp')!.textContent!.trim()).toBe('2026-11-10 10:02:03+09:00');
        expect((await decode(saved[0].blob, 'utf-16le')).split('\r\n')[0]).toBe('No.,ID,Full name,City,Memo');
        expect(findDialogButton('yes')).toBeNull();
      } finally {
        vi.useRealTimers();
      }
    });

    it('asks with confirmMessage of vueCoreOptionsKey when the call gives confirm: true', async () => {
      const { click } = mountWithOptions({ csv: { confirmMessage: 'Heavy. Continue?', progress: false } },
        async ({ downloadDataTableAll }) => {
          const promise = downloadDataTableAll('all.csv', rows, { headers }, { confirm: true });
          await nextTick();
          expect(document.body.querySelector('.dwui-modal-dialog')!.textContent).toContain('Heavy. Continue?');
          findDialogButton('yes')!.click();
          await promise;
        });
      await click();
      expect(saved).toHaveLength(1);
    });

    it('prefers the options given to the call', async () => {
      const options: DownloadDataTableAllOptions = { delimiter: ';', progress: false, timezone: false };
      const { click } = mountWithOptions({ csv: { delimiter: ',', progress: 'Loading all rows' }, snackbar: { timezone: 'Asia/Tokyo' } },
        ({ downloadDataTableAll }) => downloadDataTableAll('all.csv', rows, { headers }, options));
      await click();
      expect(snackbars()).toHaveLength(0);
      expect((await decode(saved[0].blob, 'utf-16le')).split('\r\n')[0]).toBe('No.;ID;Full name;City;Memo');
    });

    it('works without the provide', async () => {
      const { click } = mountWithOptions(undefined, ({ downloadDataTablePage }) => downloadDataTablePage('page.csv', rows, { headers }));
      await click();
      expect(saved[0].blob.type).toBe('text/csv;charset=utf-16');
    });

    it('throws when called outside setup', () => {
      expect(() => useDataTableDownload()).toThrow('useDataTableDownload() must be called inside setup().');
    });
  });
});
