export interface TilePos {
  x: number;
  y: number;
}

/**
 * Compute distance- and velocity-matched transition duration (ms) for an icon tile
 * repositioning when the pane, Details panel, or window resizes.
 *
 * - Newly mounted tiles (`prev === undefined`) or zero-displacement tiles return `0`
 *   so scrolling / folder changes never fly tiles in from (0, 0).
 * - Continuous same-row column adjustments track drag speed closely without lagging.
 * - Larger horizontal shifts and row wraps use physical pixel velocity so short shifts
 *   and cross-row wraps glide smoothly without teleporting.
 */
export function computeTileMoveMs(
  prev: TilePos | undefined,
  nextX: number,
  nextY: number,
  tileW: number,
): number {
  if (!prev) return 0;
  const dx = nextX - prev.x;
  const dy = nextY - prev.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return 0;
  if (dy === 0 && dist <= Math.max(36, tileW * 0.45)) {
    return Math.round(Math.max(48, Math.min(115, dist * 1.6)));
  }
  const speedPxPerMs = dy !== 0 ? 3.2 : 2.3;
  const minMs = dy !== 0 ? 135 : 90;
  return Math.round(Math.max(minMs, Math.min(300, dist / speedPxPerMs)));
}
