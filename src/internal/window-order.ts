let lastOrder = 0;

/**
 * ウィンドウ(OverlayBox / FloatingComponent)の重なり順を返す。後から呼んだものほど大きく、前面に出る
 *
 * @returns {number}
 */
export const nextWindowOrder = (): number => {
  lastOrder += 1;
  return lastOrder;
};
