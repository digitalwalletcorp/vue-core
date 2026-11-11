import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { saveFile } from '@/helpers/file';

const findLink = (): HTMLAnchorElement | null => document.body.querySelector('a[download]');

describe('helpers/file', () => {
  const createObjectURL = vi.fn((_: Blob) => 'blob:test');
  const revokeObjectURL = vi.fn();
  const blobs: Blob[] = [];
  // クリックした時点の a 要素の状態。片付けの後は DOM から消えるため、ここで覚える
  let clicked: { download: string; href: string; inDocument: boolean } | undefined;
  const onClick = (event: Event): void => {
    const link = event.target as HTMLAnchorElement;
    clicked = { download: link.download, href: link.getAttribute('href') ?? '', inDocument: document.body.contains(link) };
    // テスト環境で URL へ移動しないようにする
    event.preventDefault();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = '';
    clicked = undefined;
    blobs.splice(0);
    createObjectURL.mockClear();
    createObjectURL.mockImplementation((blob: Blob) => {
      blobs.push(blob);
      return 'blob:test';
    });
    revokeObjectURL.mockClear();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    document.addEventListener('click', onClick, true);
  });

  afterEach(() => {
    document.removeEventListener('click', onClick, true);
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe('saveFile', () => {
    it('clicks a link that downloads an object URL of the Blob, and revokes the URL after cleanup', async () => {
      const blob = new Blob(['a,b'], { type: 'text/csv' });
      const promise = saveFile('list.csv', blob);
      expect(clicked).toEqual({ download: 'list.csv', href: 'blob:test', inDocument: true });
      expect(createObjectURL).toHaveBeenCalledWith(blob);
      expect(findLink()).not.toBeNull();
      expect(revokeObjectURL).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1000);
      await expect(promise).resolves.toBeUndefined();
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:test');
      expect(findLink()).toBeNull();
    });

    it('uses a string as the href as it is', async () => {
      const promise = saveFile('image.png', 'data:image/png;base64,AAAA');
      expect(clicked).toEqual({ download: 'image.png', href: 'data:image/png;base64,AAAA', inDocument: true });
      expect(createObjectURL).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1000);
      await expect(promise).resolves.toBeUndefined();
      expect(revokeObjectURL).not.toHaveBeenCalled();
      expect(findLink()).toBeNull();
    });

    it('wraps an ArrayBuffer in a Blob of the given MIME type', async () => {
      const buffer = new TextEncoder().encode('{}').buffer;
      const promise = saveFile('data.json', buffer, { mimeType: 'application/json' });
      expect(blobs).toHaveLength(1);
      expect(blobs[0].type).toBe('application/json');
      expect(await blobs[0].text()).toBe('{}');
      await vi.advanceTimersByTimeAsync(1000);
      await expect(promise).resolves.toBeUndefined();
    });

    it('saves an empty file when data is omitted', async () => {
      const promise = saveFile('empty.txt');
      expect(blobs).toHaveLength(1);
      expect(blobs[0].size).toBe(0);
      expect(clicked?.href).toBe('blob:test');
      await vi.advanceTimersByTimeAsync(1000);
      await expect(promise).resolves.toBeUndefined();
    });
  });
});
