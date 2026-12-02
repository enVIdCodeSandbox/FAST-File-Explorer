/**
 * Tracks vertical scroll velocity so virtualizer overscan, thumbnail scheduling,
 * and column detail fetching adapt smoothly to how fast the user scrolls.
 */

export class ScrollVelocityTracker {
  private lastOffset = 0;
  private lastTimeMs = 0;
  private smoothedPxPerSec = 0;
  private hasSample = false;

  reset(): void {
    this.lastOffset = 0;
    this.lastTimeMs = 0;
    this.smoothedPxPerSec = 0;
    this.hasSample = false;
  }

  /** Record a scroll offset (in CSS pixels) at `nowMs` and return the updated velocity (px/s). */
  push(scrollTop: number, nowMs: number = performance.now()): number {
    if (!this.hasSample) {
      this.hasSample = true;
      this.lastOffset = scrollTop;
      this.lastTimeMs = nowMs;
      this.smoothedPxPerSec = 0;
      return 0;
    }
    const dt = nowMs - this.lastTimeMs;
    if (dt <= 0) return this.smoothedPxPerSec;
    if (dt > 300) {
      // Fresh scroll gesture after idle pause.
      this.lastOffset = scrollTop;
      this.lastTimeMs = nowMs;
      this.smoothedPxPerSec = 0;
      return 0;
    }
    const instant = (Math.abs(scrollTop - this.lastOffset) / dt) * 1000;
    // Weight recent bursts smoothly without jitter from 1-pixel trackpad subframes.
    const alpha = Math.min(0.85, Math.max(0.25, dt / 60));
    this.smoothedPxPerSec = this.smoothedPxPerSec * (1 - alpha) + instant * alpha;
    this.lastOffset = scrollTop;
    this.lastTimeMs = nowMs;
    return this.smoothedPxPerSec;
  }

  /** Query velocity at `nowMs`; decays back to 0 once scrolling stops for >120ms. */
  velocity(nowMs: number = performance.now()): number {
    if (!this.hasSample) return 0;
    const idleMs = nowMs - this.lastTimeMs;
    if (idleMs > 120) return 0;
    if (idleMs > 60) return this.smoothedPxPerSec * Math.max(0, 1 - (idleMs - 60) / 60);
    return this.smoothedPxPerSec;
  }
}

export interface AdaptiveScrollPlan {
  /** Overscan rows passed to the virtualizer for the current scroll speed. */
  overscan: number;
  /** How long a row should stay mounted before queueing its thumbnail. */
  thumbSettleMs: number;
  /** Debounce delay before requesting expensive disk column details for visible rows. */
  detailDelayMs: number;
  /** Pause new thumbnail decodes during ultra-fast flings so off-screen frames don't queue. */
  pauseThumbs: boolean;
}

const FAST_FLING_PX_PER_SEC = 1800;
const MODERATE_START_PX_PER_SEC = 300;

export function adaptiveScrollPlan(
  velocityPxPerSec: number,
  baseOverscan: number,
  baseThumbDelayMs: number,
  lazyLoading: boolean,
): AdaptiveScrollPlan {
  const safeOverscan = Math.max(2, Math.round(baseOverscan));
  const safeThumbMs = Math.max(0, Math.round(baseThumbDelayMs));

  if (!lazyLoading) {
    return {
      overscan: velocityPxPerSec >= FAST_FLING_PX_PER_SEC ? 40 : 80,
      thumbSettleMs: velocityPxPerSec >= FAST_FLING_PX_PER_SEC ? safeThumbMs + 60 : safeThumbMs,
      detailDelayMs: velocityPxPerSec >= FAST_FLING_PX_PER_SEC ? 160 : 60,
      pauseThumbs: velocityPxPerSec >= FAST_FLING_PX_PER_SEC,
    };
  }

  if (velocityPxPerSec >= FAST_FLING_PX_PER_SEC) {
    return {
      // Keep virtualizer buffer modest on flings instead of trying to materialize thousands of rows at once.
      overscan: Math.min(20, Math.max(4, Math.round(safeOverscan * 0.75))),
      thumbSettleMs: safeThumbMs + 90,
      detailDelayMs: 180,
      pauseThumbs: true,
    };
  }

  if (velocityPxPerSec <= MODERATE_START_PX_PER_SEC) {
    return {
      overscan: safeOverscan,
      thumbSettleMs: safeThumbMs,
      detailDelayMs: 60,
      pauseThumbs: false,
    };
  }

  const ratio = (velocityPxPerSec - MODERATE_START_PX_PER_SEC) / (FAST_FLING_PX_PER_SEC - MODERATE_START_PX_PER_SEC);
  return {
    overscan: Math.min(48, Math.round(safeOverscan * (1 + ratio * 0.9))),
    thumbSettleMs: Math.round(safeThumbMs + ratio * 45),
    detailDelayMs: Math.round(60 + ratio * 75),
    pauseThumbs: false,
  };
}
