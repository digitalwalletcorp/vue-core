import { describe, it, expect } from 'vitest';
import { computeAnchoredPosition } from '@/internal/anchored-position';
import type { AnchorRect, PopoverPlacement, Size } from '@/internal/anchored-position';

describe('anchored-position', () => {
  describe('computeAnchoredPosition', () => {
    const viewport = { width: 1000, height: 800 };
    // 中央付近のアンカー。どの向きにも十分な空きがある
    const anchor = { top: 400, left: 500, width: 20, height: 20 };
    const panel = { width: 200, height: 100 };
    const offset = 4;
    const margin = 8;
    const arrowMargin = 12;
    const compute = (placement: PopoverPlacement, a: AnchorRect = anchor, p: Size = panel, v: Size = viewport) =>
      computeAnchoredPosition(a, p, v, { placement, offset, margin, arrowMargin });

    it.each<[PopoverPlacement, number, number, number]>([
      ['bottom-start', 424, 500, 12],
      ['bottom', 424, 410, 100],
      ['bottom-end', 424, 320, 188],
      ['top-start', 296, 500, 12],
      ['top', 296, 410, 100],
      ['top-end', 296, 320, 188],
      ['right-start', 400, 524, 12],
      ['right', 360, 524, 50],
      ['right-end', 320, 524, 88],
      ['left-start', 400, 296, 12],
      ['left', 360, 296, 50],
      ['left-end', 320, 296, 88]
    ])('places %s next to the anchor', (placement, top, left, arrow) => {
      const [side] = placement.split('-');
      expect(compute(placement)).toEqual({ top, left, side, arrow });
    });

    it('flips to the top when there is no room below but there is above', () => {
      const low = { top: 750, left: 500, width: 20, height: 20 };
      expect(compute('bottom-start', low)).toEqual({ top: 646, left: 500, side: 'top', arrow: 12 });
    });

    it('flips to the right when there is no room on the left but there is on the right', () => {
      const nearLeft = { top: 400, left: 50, width: 20, height: 20 };
      expect(compute('left', nearLeft)).toEqual({ top: 360, left: 74, side: 'right', arrow: 50 });
    });

    it('keeps the requested side when the opposite side is not larger', () => {
      // 下にも上にも収まらないが、下の方が広い
      const tall = { width: 200, height: 760 };
      const result = compute('bottom-start', { top: 40, left: 500, width: 20, height: 20 }, tall);
      expect(result.side).toBe('bottom');
      // 収まらない分は下端に寄せる
      expect(result.top).toBe(800 - margin - 760);
    });

    it('shifts the panel inside the viewport and keeps the arrow on the anchor', () => {
      const nearRight = { top: 400, left: 950, width: 20, height: 20 };
      // パネルは 792 に寄せられ、矢印はアンカーの中心 960 を指す
      expect(compute('bottom-start', nearRight)).toEqual({ top: 424, left: 792, side: 'bottom', arrow: 168 });
      const nearTop = { top: 10, left: 500, width: 20, height: 20 };
      expect(compute('right-end', nearTop)).toEqual({ top: margin, left: 524, side: 'right', arrow: 12 });
    });

    it('keeps the arrow away from the corners of the panel', () => {
      // アンカーの中心はパネルの端から 10 だが、矢印は arrowMargin まで内側に寄せる
      expect(compute('bottom-start').arrow).toBe(arrowMargin);
      expect(compute('bottom-end').arrow).toBe(200 - arrowMargin);
    });

    it('pins a panel larger than the viewport to the margin', () => {
      const huge = { width: 1200, height: 100 };
      expect(compute('bottom', anchor, huge).left).toBe(margin);
    });
  });
});
