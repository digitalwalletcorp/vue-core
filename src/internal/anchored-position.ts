/**
 * 基準要素(アンカー)に対するパネルの配置。向きと揃えをハイフンでつなぐ
 * 向きだけを指定したときは中央揃え
 */
export type PopoverPlacement =
  | 'top' | 'top-start' | 'top-end'
  | 'bottom' | 'bottom-start' | 'bottom-end'
  | 'left' | 'left-start' | 'left-end'
  | 'right' | 'right-start' | 'right-end';

export type Side = 'top' | 'bottom' | 'left' | 'right';
type Align = 'start' | 'center' | 'end';

/** ビューポート座標の矩形 */
export interface AnchorRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface AnchoredPositionOptions {
  /** 配置 */
  placement: PopoverPlacement;
  /** アンカーとパネルの間隔 */
  offset: number;
  /** ビューポートの端との最小の余白 */
  margin: number;
  /** 矢印の中心をパネルの端からどれだけ内側に収めるか */
  arrowMargin: number;
}

export interface AnchoredPosition {
  /** パネルの上端のビューポート座標 */
  top: number;
  /** パネルの左端のビューポート座標 */
  left: number;
  /** 実際に配置した向き。収まらずに反転した場合は指定と異なる */
  side: Side;
  /** 矢印の中心の位置。上下に出したときはパネルの左端から、左右に出したときは上端からの距離 */
  arrow: number;
}

const opposite: Record<Side, Side> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left'
};

const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), max);

/**
 * アンカーに対するパネルの配置座標を計算する
 * 指定した向きに収まらないときは、反対側の方が広ければ反対側に出す。
 * 揃えの方向にはみ出す分はビューポートの内側にずらし、それでも収まらない分は端に寄せる。
 * 矢印はずらした後のパネル上でアンカーの中心を指す位置に置く。
 *
 * @param {AnchorRect} anchor 基準要素の矩形
 * @param {Size} panel パネルの寸法
 * @param {Size} viewport ビューポートの寸法
 * @param {AnchoredPositionOptions} options 配置・間隔・余白
 * @returns {AnchoredPosition}
 */
export const computeAnchoredPosition = (
  anchor: AnchorRect,
  panel: Size,
  viewport: Size,
  options: AnchoredPositionOptions
): AnchoredPosition => {
  const { offset, margin, arrowMargin } = options;
  const [requested, align = 'center'] = options.placement.split('-') as [Side, Align | undefined];
  const vertical = requested === 'top' || requested === 'bottom';
  const anchorBottom = anchor.top + anchor.height;
  const anchorRight = anchor.left + anchor.width;

  // 向きの軸: 指定した向きに収まらず、反対側の方が広ければ反転する
  const room: Record<Side, number> = {
    top: anchor.top - margin,
    bottom: viewport.height - anchorBottom - margin,
    left: anchor.left - margin,
    right: viewport.width - anchorRight - margin
  };
  const needed = (vertical ? panel.height : panel.width) + offset;
  const fits = needed <= room[requested];
  const side = fits || room[opposite[requested]] <= room[requested] ? requested : opposite[requested];

  let mainStart: number;
  switch (side) {
    case 'top':
      mainStart = anchor.top - offset - panel.height;
      break;
    case 'bottom':
      mainStart = anchorBottom + offset;
      break;
    case 'left':
      mainStart = anchor.left - offset - panel.width;
      break;
    default:
      mainStart = anchorRight + offset;
      break;
  }

  // 揃えの軸: start は辺をそろえ、center は中央をそろえ、end は反対の辺をそろえる
  const alignStart = vertical ? anchor.left : anchor.top;
  const anchorAlignSize = vertical ? anchor.width : anchor.height;
  const panelAlignSize = vertical ? panel.width : panel.height;
  let aligned: number;
  switch (align) {
    case 'start':
      aligned = alignStart;
      break;
    case 'end':
      aligned = alignStart + anchorAlignSize - panelAlignSize;
      break;
    default:
      aligned = alignStart + (anchorAlignSize - panelAlignSize) / 2;
      break;
  }

  // ビューポートに収まらない分は端に寄せる。パネルがビューポートより大きいときは margin 側を優先する
  const top = clamp(vertical ? mainStart : aligned, margin, Math.max(margin, viewport.height - margin - panel.height));
  const left = clamp(vertical ? aligned : mainStart, margin, Math.max(margin, viewport.width - margin - panel.width));

  const anchorCenter = alignStart + anchorAlignSize / 2;
  const panelStart = vertical ? left : top;
  const arrow = clamp(anchorCenter - panelStart, arrowMargin, Math.max(arrowMargin, panelAlignSize - arrowMargin));

  return { top, left, side, arrow };
};
